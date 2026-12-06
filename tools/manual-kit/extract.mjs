#!/usr/bin/env node
/**
 * Step 1 (no AI): cuts every manual page of one model into step panels and part tiles.
 *
 *   node tools/manual-kit/extract.mjs <modelDir> [--profile yahboom] [--out work]
 *
 * <modelDir> holds the page images of ONE model (jpg/png), named so they sort in page order
 * (p13.jpg, p14.jpg… or 01.jpg, 02.jpg…). Writes work/<model>/:
 *   layout.json          steps → their part tiles and panels (paths), page and box of each crop
 *   tiles/s02-t3.png     one part from the parts list (drawing + "×N"), 2× upscaled for reading
 *   panels/s02-p1.png    one step drawing
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { analyzePage, groupSteps } from "./lib/layout.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const profileName = opt("--profile", "yahboom");
const outRoot = resolve(opt("--out", "work"));
const modelDir = args[0];
if (!modelDir) {
  console.error("Usage: node tools/manual-kit/extract.mjs <modelDir> [--profile yahboom] [--out work]");
  process.exit(1);
}

const profile = JSON.parse(readFileSync(join(here, "profiles", `${profileName}.json`), "utf8"));
const model = basename(resolve(modelDir));
const out = join(outRoot, model);
mkdirSync(join(out, "tiles"), { recursive: true });
mkdirSync(join(out, "panels"), { recursive: true });

const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
const files = readdirSync(modelDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort(natural);
if (files.length === 0) {
  console.error(`No page images in ${modelDir}`);
  process.exit(1);
}

const pages = [];
for (const file of files) {
  const path = join(modelDir, file);
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const page = analyzePage({ width: info.width, height: info.height, data }, profile);
  page.file = file;
  page.path = path;
  pages.push(page);
  console.log(`${file}: ${page.panels.length} panels, ${page.callouts.length} parts lists, ` +
    `${page.callouts.reduce((n, c) => n + c.tiles.length, 0)} parts`);
  if (page.panels.length === 0) console.warn(`  ! no panels found — check profiles/${profileName}.json colours`);
}

const pad = 8;
const crop = async (page, [x, y, w, h], to, scale = 1) => {
  const left = Math.max(0, x - pad), top = Math.max(0, y - pad);
  const width = Math.min(page.width - left, w + 2 * pad), height = Math.min(page.height - top, h + 2 * pad);
  let img = sharp(page.path).extract({ left, top, width, height });
  if (scale !== 1) img = img.resize({ width: Math.round(width * scale), kernel: "lanczos3" });
  await img.png().toFile(join(out, to));
  return to.replace(/\\/g, "/");
};

const steps = [];
for (const s of groupSteps(pages)) {
  const id = `s${String(s.step).padStart(2, "0")}`;
  const step = { step: s.step, tiles: [], panels: [] };
  if (s.callout) {
    const page = pages[s.callout.page];
    const callout = page.callouts[s.callout.index];
    step.partsList = { page: page.file, box: callout.box };
    let t = 0;
    for (const tile of callout.tiles) {
      t++;
      step.tiles.push({ file: await crop(page, tile.box, join("tiles", `${id}-t${t}.png`), 2), page: page.file, box: tile.box });
    }
  }
  let k = 0;
  for (const ref of s.panels) {
    k++;
    const page = pages[ref.page];
    const panel = page.panels[ref.index];
    step.panels.push({ file: await crop(page, panel.box, join("panels", `${id}-p${k}.png`)), page: page.file, box: panel.box });
  }
  steps.push(step);
}

const layout = { model, profile: profileName, source: resolve(modelDir), pages: files, steps };
writeFileSync(join(out, "layout.json"), JSON.stringify(layout, null, 2) + "\n");
console.log(`→ ${join(out, "layout.json")}: ${steps.length} steps, ` +
  `${steps.reduce((n, s) => n + s.tiles.length, 0)} part tiles, ${steps.reduce((n, s) => n + s.panels.length, 0)} panels`);
const noList = steps.filter((s) => s.tiles.length === 0).map((s) => s.step);
if (noList.length) console.warn(`  ! steps without a parts list: ${noList.join(", ")} (first page may start mid-step)`);
void extname;
