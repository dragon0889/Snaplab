#!/usr/bin/env node
/**
 * Step 3 (no AI): checks a model's steps.draft.json against what extract.mjs cut and against the kit catalogue.
 *
 *   node tools/manual-kit/validate.mjs work/<model> [--catalog assets-src/manuals/kit-parts.json]
 *
 * Exit 1 = structural error (a step or a part tile missing, unknown part id…); warnings never fail.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function validate(layout, draft, catalog) {
  const errors = [], warnings = [];
  const parts = new Map((catalog.parts ?? []).map((p) => [p.id, p]));
  if (draft.steps.length !== layout.steps.length)
    errors.push(`steps: draft has ${draft.steps.length}, layout has ${layout.steps.length}`);
  for (const ls of layout.steps) {
    const ds = draft.steps.find((s) => s.step === ls.step);
    if (!ds) { errors.push(`step ${ls.step}: missing in draft`); continue; }
    if (!ds.textVi || !ds.textVi.trim()) errors.push(`step ${ls.step}: textVi empty`);
    else if (ds.textVi.length > 160) warnings.push(`step ${ls.step}: textVi longer than 160 characters`);
    const expected = new Set(ls.tiles.map((t) => t.file));
    const used = new Set();
    for (const p of ds.parts ?? []) {
      const where = `step ${ls.step} ${p.tile}`;
      if (!expected.has(p.tile)) errors.push(`${where}: not a tile of this step`);
      if (used.has(p.tile)) errors.push(`${where}: used twice`);
      used.add(p.tile);
      if (!Number.isInteger(p.qty) || p.qty < 1) errors.push(`${where}: qty must be a positive integer`);
      if (p.partId === null) warnings.push(`${where}: part not identified`);
      else if (!parts.has(p.partId)) errors.push(`${where}: partId "${p.partId}" is not in the catalogue`);
      else if (parts.get(p.partId).status !== "confirmed") warnings.push(`${where}: "${p.partId}" is still a candidate`);
      if (p.confidence !== "high") warnings.push(`${where}: confidence ${p.confidence}${p.note ? ` — ${p.note}` : ""}`);
    }
    for (const t of expected) if (!used.has(t)) errors.push(`step ${ls.step}: tile ${t} has no part`);
  }
  return { errors, warnings };
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli) {
  const args = process.argv.slice(2);
  const ci = args.indexOf("--catalog");
  const catalogPath = ci >= 0 ? args.splice(ci, 2)[1] : "assets-src/manuals/kit-parts.json";
  const dir = args[0];
  if (!dir) { console.error("Usage: node tools/manual-kit/validate.mjs work/<model> [--catalog path]"); process.exit(1); }
  const read = (p) => JSON.parse(readFileSync(p, "utf8"));
  if (!existsSync(join(dir, "steps.draft.json"))) { console.error(`No ${join(dir, "steps.draft.json")} yet`); process.exit(1); }
  const { errors, warnings } = validate(read(join(dir, "layout.json")), read(join(dir, "steps.draft.json")),
    existsSync(catalogPath) ? read(catalogPath) : { parts: [] });
  for (const e of errors) console.log(`ERROR  ${e}`);
  for (const w of warnings) console.log(`warn   ${w}`);
  console.log(`${dir}: ${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(errors.length ? 1 : 0);
}
