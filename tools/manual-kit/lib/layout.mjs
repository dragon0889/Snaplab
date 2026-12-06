// Pure layout analysis for assembly-manual pages. No I/O and no dependencies, so it runs in Node and in a browser.
// An image is { width, height, data } where data is RGBA (Uint8Array / Uint8ClampedArray / Buffer).

const near = (d, i, c, tol) =>
  Math.abs(d[i] - c[0]) <= tol && Math.abs(d[i + 1] - c[1]) <= tol && Math.abs(d[i + 2] - c[2]) <= tol;

/** Connected regions of a colour (sampled every `step` px). Returns boxes [x, y, w, h] at least minW × minH. */
export function findBoxes(img, color, tol, { step = 4, minW = 0, minH = 0 } = {}) {
  const { width: W, height: H, data: d } = img;
  const gw = Math.floor(W / step), gh = Math.floor(H / step), n = gw * gh;
  const mask = new Uint8Array(n);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) if (near(d, (y * step * W + x * step) * 4, color, tol)) mask[y * gw + x] = 1;
  const seen = new Uint8Array(n), out = [];
  for (let s = 0; s < n; s++) {
    if (!mask[s] || seen[s]) continue;
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    const stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const p = stack.pop(), x = p % gw, y = (p / gw) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && mask[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
      if (x < gw - 1 && mask[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
      if (y > 0 && mask[p - gw] && !seen[p - gw]) { seen[p - gw] = 1; stack.push(p - gw); }
      if (y < gh - 1 && mask[p + gw] && !seen[p + gw]) { seen[p + gw] = 1; stack.push(p + gw); }
    }
    const box = [x0 * step, y0 * step, (x1 - x0 + 1) * step, (y1 - y0 + 1) * step];
    if (box[2] >= minW && box[3] >= minH) out.push(box);
  }
  return out;
}

/** Column runs inside a box that contain something other than the background colour. */
function columnRuns(img, [bx, by, bw, bh], bg, tolBg, mergeGap, pad = 6) {
  const { width: W, data: d } = img;
  const occ = [];
  for (let x = bx; x < bx + bw; x++) {
    let k = false;
    for (let y = by + pad; y < by + bh - pad && !k; y++) if (!near(d, (y * W + x) * 4, bg, tolBg)) k = true;
    occ.push(k);
  }
  const runs = [];
  let s = -1;
  for (let i = 0; i <= occ.length; i++) {
    if (i < occ.length && occ[i]) { if (s < 0) s = i; }
    else if (s >= 0) { runs.push([bx + s, i - s]); s = -1; }
  }
  const merged = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    if (last && r[0] - (last[0] + last[1]) < mergeGap) last[1] = r[0] + r[1] - last[0];
    else merged.push([...r]);
  }
  return merged;
}

/** Vertical extent [top, bottom] of non-background pixels in a column range. */
function rowExtent(img, x, w, by, bh, bg, tolBg) {
  const { width: W, data: d } = img;
  let top = -1, bottom = -1;
  for (let y = by; y < by + bh; y++)
    for (let xx = x; xx < x + w; xx++)
      if (!near(d, (y * W + xx) * 4, bg, tolBg)) { if (top < 0) top = y; bottom = y; break; }
  return [top, bottom];
}

/**
 * Splits a callout box into part tiles. Each tile = { box, icon, qty }: `icon` is the part drawing, `qty` the
 * "×N" text at its lower right (null when not found). Quantities are read later by the model, not by OCR.
 */
export function splitTiles(img, box, bg, { tolBg = 20, mergeGap = 12, minTileW = 30, pad = 6, maxQtyW = 80 } = {}) {
  const [, by, , bh] = box;
  const tiles = [];
  for (const [x, w] of columnRuns(img, box, bg, tolBg, mergeGap, pad)) {
    if (w < minTileW) continue; // frame edges
    const inner = columnRuns(img, [x, by, w, bh], bg, tolBg, 3, pad);
    // Trailing short runs sitting in the lower part of the tile are the "×N" text.
    let cut = inner.length;
    while (cut > 1) {
      const [rx, rw] = inner[cut - 1];
      const [t, b] = rowExtent(img, rx, rw, by + pad, bh - 2 * pad, bg, tolBg);
      const textLike = t >= 0 && b - t < bh * 0.45 && t > by + bh * 0.35;
      if (!textLike) break;
      cut--;
    }
    const iconEnd = cut < inner.length ? inner[cut][0] : x + w;
    const tile = { box: [x, by, w, bh], icon: [x, by, Math.max(1, iconEnd - x), bh], qty: null };
    if (cut < inner.length) tile.qty = [inner[cut][0], by, x + w - inner[cut][0], bh];
    // A lone "×N" that drifted away from its icon (wide gap) is not a tile: attach it to the previous one.
    const [t, b] = rowExtent(img, x, w, by + pad, bh - 2 * pad, bg, tolBg);
    const onlyText = w < maxQtyW && t >= 0 && b - t < bh * 0.45 && t > by + bh * 0.35;
    const prev = tiles[tiles.length - 1];
    if (onlyText && prev) {
      prev.box[2] = x + w - prev.box[0];
      prev.qty = [x, by, w, bh];
      continue;
    }
    tiles.push(tile);
  }
  return tiles;
}

/**
 * Finds the callouts (parts lists) and step panels of one page and attaches each callout to the panel right
 * below it. Returns { callouts: [{box, tiles, panelIndex}], panels: [{box, row, col}] } in reading order.
 */
export function analyzePage(img, rawProfile) {
  const profile = scaleProfile(rawProfile, img.width);
  const cp = profile.callout, pp = profile.panel;
  // Sample every 4 px at the reference size, finer on smaller pages so thin panel borders are not skipped.
  const step = Math.max(1, Math.min(4, Math.round((4 * img.width) / (rawProfile.refWidth ?? img.width))));
  const panelBoxes = findBoxes(img, pp.borderColor, pp.tol, { step, minW: pp.minW, minH: pp.minH });
  // Reading order: rows by top edge (within rowTol), then left to right.
  panelBoxes.sort((a, b) => (Math.abs(a[1] - b[1]) <= pp.rowTol ? a[0] - b[0] : a[1] - b[1]));
  let row = -1, rowTop = -Infinity, col = 0;
  const panels = panelBoxes.map((box) => {
    if (box[1] - rowTop > pp.rowTol) { row++; rowTop = box[1]; col = 0; } else col++;
    return { box, row, col };
  });

  const callouts = [];
  for (const box of findBoxes(img, cp.fillColor, cp.tol, { step, minW: cp.minW, minH: cp.minH })) {
    const tiles = splitTiles(img, box, cp.fillColor, cp.tiles);
    if (tiles.length === 0) continue; // e.g. the empty title badge
    // The panel this callout introduces: the nearest panel below that overlaps it horizontally.
    let best = -1, bestGap = Infinity;
    panels.forEach((p, i) => {
      const gap = p.box[1] - (box[1] + box[3]);
      const overlap = Math.min(box[0] + box[2], p.box[0] + p.box[2]) - Math.max(box[0], p.box[0]);
      if (gap >= 0 && gap < bestGap && overlap > 0) { best = i; bestGap = gap; }
    });
    callouts.push({ box, tiles, panelIndex: best });
  }
  callouts.sort((a, b) => a.panelIndex - b.panelIndex);
  return { width: img.width, height: img.height, callouts, panels };
}

/**
 * Groups the panels of a whole model (pages in order) into steps: a callout starts a new step at its panel;
 * panels before the first callout on a page continue the previous step.
 */
export function groupSteps(pages) {
  const steps = [];
  pages.forEach((page, pageIndex) => {
    const startAt = new Map(page.callouts.filter((c) => c.panelIndex >= 0).map((c, k) => [c.panelIndex, k]));
    page.panels.forEach((panel, i) => {
      if (startAt.has(i)) steps.push({ step: steps.length + 1, callout: { page: pageIndex, index: startAt.get(i) }, panels: [] });
      if (steps.length === 0) steps.push({ step: 1, callout: null, panels: [] });
      steps[steps.length - 1].panels.push({ page: pageIndex, index: i });
    });
  });
  return steps;
}

/** Pixel sizes in a profile are measured at `refWidth`; scale them to this page's width. */
export function scaleProfile(profile, width) {
  const k = profile.refWidth ? width / profile.refWidth : 1;
  if (k === 1) return profile;
  const px = (v) => Math.max(1, Math.round(v * k));
  const t = profile.callout.tiles ?? {};
  return {
    ...profile,
    callout: {
      ...profile.callout,
      minW: px(profile.callout.minW), minH: px(profile.callout.minH),
      tiles: { ...t, mergeGap: px(t.mergeGap ?? 12), minTileW: px(t.minTileW ?? 30), pad: px(t.pad ?? 6), maxQtyW: px(t.maxQtyW ?? 80) },
    },
    panel: { ...profile.panel, minW: px(profile.panel.minW), minH: px(profile.panel.minH), rowTol: px(profile.panel.rowTol) },
  };
}
