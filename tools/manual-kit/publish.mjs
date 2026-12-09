// Publishes a reviewed manual (work/<model>/steps.draft.json + layout.json) for the web:
// public/manuals/<model>/steps.json and small WebP images of every panel and part tile.
// Usage: node tools/manual-kit/publish.mjs <model> [<model> ...]   (run from the repo root)
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const root = process.cwd();
const catalogue = JSON.parse(readFileSync(join(root, "assets-src/manuals/kit-parts.json"), "utf8"));
const partById = new Map(catalogue.parts.map((p) => [p.id, p]));
/** The panels have a light-blue rounded frame; cut it off. */
const FRAME_PX = 20;

async function webp(src, dest, width, trim) {
  let img = sharp(src);
  if (trim) {
    const { width: w, height: h } = await img.metadata();
    img = sharp(src).extract({ left: trim, top: trim, width: w - 2 * trim, height: h - 2 * trim });
  }
  await img.resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(dest);
}

/**
 * Cuts the rounded frame line off a PDF page picture and whites out the page number (bottom right) and, when given,
 * the blue parts box (top left; the step shows it separately).
 */
async function cleanPdfFrame(file, partsBox) {
  const { width: w, height: h } = await sharp(file).metadata();
  const inset = Math.round(w * 0.04);
  const cw = w - 2 * inset;
  const ch = h - 2 * inset;
  const white = (left, top, width, height) => ({
    input: { create: { width: Math.max(1, width), height: Math.max(1, height), channels: 3, background: "#ffffff" } },
    left: Math.max(0, left),
    top: Math.max(0, top),
  });
  const patches = [white(Math.round(cw * 0.9), Math.round(ch * 0.86), cw - Math.round(cw * 0.9), ch - Math.round(ch * 0.86))];
  if (partsBox) patches.push(white(0, 0, Math.min(cw, partsBox.width - inset + 6), Math.min(ch, partsBox.height - inset + 6)));
  return sharp(file).extract({ left: inset, top: inset, width: cw, height: ch }).flatten({ background: "#ffffff" }).composite(patches).png().toBuffer();
}

/** The smallest box holding the drawing of every frame, padded, with a 16:9 shape. */
async function unionContentBox(buffers) {
  const { width: w, height: h } = await sharp(buffers[0]).metadata();
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (const buf of buffers) {
    const { info } = await sharp(buf).trim({ background: "#ffffff", threshold: 20 }).toBuffer({ resolveWithObject: true });
    const left = -(info.trimOffsetLeft ?? 0);
    const top = -(info.trimOffsetTop ?? 0);
    x0 = Math.min(x0, left); y0 = Math.min(y0, top);
    x1 = Math.max(x1, left + info.width); y1 = Math.max(y1, top + info.height);
  }
  const pad = Math.round(w * 0.03);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w, x1 + pad); y1 = Math.min(h, y1 + pad);
  // Grow the short side to 16:9 around the centre, within the picture.
  let bw = x1 - x0, bh = y1 - y0;
  if (bw / bh > 16 / 9) bh = Math.min(h, Math.round(bw * 9 / 16)); else bw = Math.min(w, Math.round(bh * 16 / 9));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const left = Math.max(0, Math.min(w - bw, Math.round(cx - bw / 2)));
  const top = Math.max(0, Math.min(h - bh, Math.round(cy - bh / 2)));
  return { left, top, width: bw, height: bh };
}

/** A manual cut from a PDF (pdf_steps.py): one picture of the parts box per step, captions written by hand. */
async function publishPdf(model, work, out) {
  const layout = JSON.parse(readFileSync(join(work, "pdf-layout.json"), "utf8"));
  const captions = JSON.parse(readFileSync(join(work, "captions.json"), "utf8"));
  if (captions.length !== layout.steps.length) throw new Error(`${model}: ${captions.length} captions for ${layout.steps.length} steps`);
  const steps = [];
  for (const s of layout.steps) {
    const tag = String(s.step).padStart(2, "0");
    // Clean every frame (no frame line, no page number), then crop all frames of the step to the same box around
    // the drawing so that the model does not change size from one frame to the next.
    const partsBox = s.parts ? await sharp(join(work, s.parts)).metadata() : null;
    const cleaned = await Promise.all(s.panels.map((file, i) => cleanPdfFrame(join(work, file), i === 0 ? partsBox : null)));
    const box = await unionContentBox(cleaned);
    const panels = [];
    for (const [i, buf] of cleaned.entries()) {
      const name = `s${tag}-p${i + 1}.webp`;
      await sharp(buf).extract(box).resize({ width: 720, height: 405, fit: "contain", background: "#ffffff", withoutEnlargement: false }).webp({ quality: 78 }).toFile(join(out, name));
      panels.push(`/manuals/${model}/${name}`);
    }
    let partsImage;
    if (s.parts) {
      partsImage = `/manuals/${model}/s${tag}-parts.webp`;
      await sharp(join(work, s.parts)).resize({ height: 72 }).webp({ quality: 80 }).toFile(join(out, `s${tag}-parts.webp`));
    }
    steps.push({ step: s.step, textVi: captions[s.step - 1], panels, parts: [], ...(partsImage ? { partsImage } : {}) });
  }
  return { source: "Yahboom WOM Sensor Kit", steps };
}

async function publish(model) {
  const work = join(root, "work", model);
  if (existsSync(join(work, "pdf-layout.json"))) {
    const out = join(root, "public/manuals", model);
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    const { source, steps } = await publishPdf(model, work, out);
    writeFileSync(join(out, "steps.json"), JSON.stringify({ model, source, stepCount: steps.length, steps }, null, 2) + "\n");
    console.log(`${model}: ${steps.length} steps, ${steps.reduce((n, s) => n + s.panels.length, 0)} panels`);
    return;
  }
  const layout = JSON.parse(readFileSync(join(work, "layout.json"), "utf8"));
  const draft = JSON.parse(readFileSync(join(work, "steps.draft.json"), "utf8"));
  const out = join(root, "public/manuals", model);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const steps = [];
  for (const s of draft.steps) {
    const lay = layout.steps.find((l) => l.step === s.step);
    if (!lay) throw new Error(`${model}: step ${s.step} is not in layout.json`);
    const tag = String(s.step).padStart(2, "0");
    const panels = [];
    for (const [i, p] of lay.panels.entries()) {
      const name = `s${tag}-p${i + 1}.webp`;
      await webp(join(work, p.file), join(out, name), 720, FRAME_PX);
      panels.push(`/manuals/${model}/${name}`);
    }
    const parts = [];
    for (const [i, p] of s.parts.entries()) {
      const known = partById.get(p.partId);
      const name = `s${tag}-t${i + 1}.webp`;
      await webp(join(work, p.tile), join(out, name), 120, 0);
      parts.push({ id: p.partId, nameVi: known?.nameVi ?? p.partId, qty: p.qty, image: `/manuals/${model}/${name}` });
    }
    steps.push({ step: s.step, textVi: s.textVi, panels, parts });
  }
  const json = { model, source: "Yahboom Super Kit", stepCount: steps.length, steps };
  writeFileSync(join(out, "steps.json"), JSON.stringify(json, null, 2) + "\n");
  console.log(`${model}: ${steps.length} steps, ${steps.reduce((n, s) => n + s.panels.length, 0)} panels`);
}

const models = process.argv.slice(2);
if (models.length === 0) {
  console.error("usage: node tools/manual-kit/publish.mjs <model> [...]");
  process.exit(1);
}
for (const m of models) await publish(m);
