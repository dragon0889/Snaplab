// Publishes a reviewed manual (work/<model>/steps.draft.json + layout.json) for the web:
// public/manuals/<model>/steps.json and small WebP images of every panel and part tile.
// Usage: node tools/manual-kit/publish.mjs <model> [<model> ...]   (run from the repo root)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

async function publish(model) {
  const work = join(root, "work", model);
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
  const json = { model, source: "Yahboom Building:bit Super Kit", stepCount: steps.length, steps };
  writeFileSync(join(out, "steps.json"), JSON.stringify(json, null, 2) + "\n");
  console.log(`${model}: ${steps.length} steps, ${steps.reduce((n, s) => n + s.panels.length, 0)} panels`);
}

const models = process.argv.slice(2);
if (models.length === 0) {
  console.error("usage: node tools/manual-kit/publish.mjs <model> [...]");
  process.exit(1);
}
for (const m of models) await publish(m);
