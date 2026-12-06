// Pure image fingerprints for de-duplicating part icons across pages and models. No dependencies.

const isBg = (d, i, bg, tol) =>
  Math.abs(d[i] - bg[0]) <= tol && Math.abs(d[i + 1] - bg[1]) <= tol && Math.abs(d[i + 2] - bg[2]) <= tol;

/** Tight box of non-background pixels inside [x, y, w, h]. */
export function trim(img, [x, y, w, h], bg, tol = 20) {
  const { width: W, data: d } = img;
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++)
      if (!isBg(d, (yy * W + xx) * 4, bg, tol)) {
        if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
      }
  return x1 < 0 ? [x, y, w, h] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

/** Difference hash (64 bits as a 16-char hex string) of a region; background counts as white. */
export function dHash(img, [x, y, w, h], bg, tol = 20) {
  const { width: W, data: d } = img;
  const gx = 9, gy = 8, cells = new Float64Array(gx * gy), count = new Float64Array(gx * gy);
  for (let yy = 0; yy < h; yy++) {
    const cy = Math.min(gy - 1, Math.floor((yy * gy) / h));
    for (let xx = 0; xx < w; xx++) {
      const cx = Math.min(gx - 1, Math.floor((xx * gx) / w));
      const i = ((y + yy) * W + (x + xx)) * 4;
      const v = isBg(d, i, bg, tol) ? 255 : 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      cells[cy * gx + cx] += v; count[cy * gx + cx]++;
    }
  }
  let bits = "";
  for (let r = 0; r < gy; r++)
    for (let c = 0; c < gx - 1; c++) {
      const a = cells[r * gx + c] / (count[r * gx + c] || 1), b = cells[r * gx + c + 1] / (count[r * gx + c + 1] || 1);
      bits += a > b ? "1" : "0";
    }
  let hex = "";
  for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

/** Mean colour of the saturated (non-grey, non-background) pixels; null for black/grey/white parts. */
export function mainColor(img, [x, y, w, h], bg, tol = 20) {
  const { width: W, data: d } = img;
  let r = 0, g = 0, b = 0, n = 0, dark = 0, light = 0, all = 0;
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) {
      const i = (yy * W + xx) * 4;
      if (isBg(d, i, bg, tol)) continue;
      all++;
      const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
      if (mx - mn > 40) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      else if (mx < 110) dark++;
      else if (mn > 200) light++;
    }
  if (n > all * 0.25) return { kind: "color", rgb: [Math.round(r / n), Math.round(g / n), Math.round(b / n)] };
  return { kind: dark > light ? "dark" : "light", rgb: null };
}

export function hamming(a, b) {
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) { n += x & 1; x >>= 1; }
  }
  return n;
}

const colorDist = (a, b) =>
  a.kind !== b.kind ? Infinity : a.kind !== "color" ? 0 : Math.hypot(a.rgb[0] - b.rgb[0], a.rgb[1] - b.rgb[1], a.rgb[2] - b.rgb[2]);

/**
 * Greedy clustering of icon fingerprints: same cluster when the hash is close AND the colour matches
 * (a red and a blue beam of the same shape are different parts). Items: { id, hash, color, w, h } (w, h = trimmed icon size in px).
 */
export function cluster(items, { maxHamming = 12, maxColor = 45, maxSize = 0.15 } = {}) {
  // Icons in one manual are drawn at one scale, so a 15-hole beam is visibly longer than a 7-hole one:
  // width and height (px) must agree within maxSize (log ratio) as well.
  const sizeOk = (a, b) => Math.abs(Math.log(a.w / b.w)) <= maxSize && Math.abs(Math.log(a.h / b.h)) <= maxSize;
  const clusters = [];
  for (const it of items) {
    const hit = clusters.find((c) => {
      const h = c.items[0];
      return hamming(h.hash, it.hash) <= maxHamming && colorDist(h.color, it.color) <= maxColor && sizeOk(h, it);
    });
    if (hit) hit.items.push(it);
    else clusters.push({ id: `k${String(clusters.length + 1).padStart(3, "0")}`, items: [it] });
  }
  return clusters;
}
