#!/usr/bin/env node
/**
 * Bridges the manual pipeline and the LDraw pipeline.
 * Takes the .mpd a person built in BrickLink Studio / LeoCAD and the step data Claude read from the manual, then:
 *   1. checks the model has as many building steps as the manual,
 *   2. checks each step places the parts the manual lists (LDraw id + quantity, from kit-parts.json),
 *      and an ANCHOR_<name> for each electronic/custom part,
 *   3. writes a copy with `0 !SNAPLAB STEP "<textVi>"` at the start of every step (ready for pack-ldraw.mjs).
 *
 *   node tools/manual-kit/merge-steps.mjs <studio.mpd> work/<model> [--out assets-src/ldraw/<model>.mpd]
 *        [--catalog assets-src/manuals/kit-parts.json] [--strict]
 *
 * --strict: exit 1 when any step differs from the manual (default: report only).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const norm = (n) => n.trim().replace(/\\/g, "/").toLowerCase();
const refOf = (line) => {
  const t = line.trim().split(/\s+/);
  return t[0] === "1" && t.length >= 15 ? norm(t.slice(14).join(" ")) : null;
};
const partName = (ref) => basename(ref).replace(/\.(dat|ldr|mpd)$/i, "");

/** Lines of the main (first) model of an MPD, with their index in the whole file. */
function mainModel(lines) {
  let start = 0, end = lines.length;
  const first = lines.findIndex((l) => /^\s*0\s+FILE\s/i.test(l));
  if (first >= 0) {
    start = first + 1;
    const next = lines.findIndex((l, i) => i > first && /^\s*0\s+(FILE|NOFILE)\b/i.test(l));
    if (next >= 0) end = next;
  }
  return { start, end };
}

/** Splits the main model into steps: [{ from, to }] line ranges (to = exclusive, the STEP line itself). */
export function stepRanges(lines, start, end) {
  const ranges = [];
  let from = start;
  for (let i = start; i < end; i++) {
    if (/^\s*0\s+(STEP|ROTSTEP)\b/i.test(lines[i])) { ranges.push({ from, to: i }); from = i + 1; }
  }
  const tail = lines.slice(from, end).some((l) => refOf(l));
  if (tail || ranges.length === 0) ranges.push({ from, to: end });
  return ranges;
}

export function merge(mpdText, draft, catalog) {
  const lines = mpdText.replace(/\r\n?/g, "\n").split("\n");
  const { start, end } = mainModel(lines);
  const ranges = stepRanges(lines, start, end);
  const parts = new Map((catalog.parts ?? []).map((p) => [p.id, p]));
  const report = [];
  if (ranges.length !== draft.steps.length)
    report.push({ step: null, problem: `the model has ${ranges.length} steps, the manual ${draft.steps.length}` });

  ranges.forEach((r, i) => {
    const ds = draft.steps[i];
    if (!ds) return;
    const found = {}, anchors = new Set();
    for (let k = r.from; k < r.to; k++) {
      const ref = refOf(lines[k]);
      if (!ref) continue;
      const name = partName(ref);
      if (/^anchor_/i.test(name)) anchors.add(name.slice(7));
      else found[name] = (found[name] ?? 0) + 1;
    }
    const expected = {};
    for (const p of ds.parts ?? []) {
      const c = parts.get(p.partId);
      if (!c) { report.push({ step: ds.step, problem: `part ${p.tile} not identified in the draft — not checked` }); continue; }
      if (c.ldraw) expected[c.ldraw.toLowerCase()] = (expected[c.ldraw.toLowerCase()] ?? 0) + p.qty;
      else if (c.anchor && !anchors.has(c.anchor.toLowerCase()))
        report.push({ step: ds.step, problem: `no ANCHOR_${c.anchor} for "${c.nameVi}"` });
    }
    for (const [id, qty] of Object.entries(expected)) {
      const got = found[id] ?? 0;
      if (got !== qty) report.push({ step: ds.step, problem: `${id}: manual ${qty}, model ${got}` });
    }
    for (const [id, qty] of Object.entries(found))
      if (!(id in expected)) report.push({ step: ds.step, problem: `${id} ×${qty} in the model but not in the manual's list (sub-model or another part?)` });
  });

  // Rewrite: drop old SNAPLAB text, put the manual's text first in each step.
  const out = [];
  const startOf = new Map(ranges.map((r, i) => [r.from, i]));
  for (let k = 0; k < lines.length; k++) {
    if (startOf.has(k)) {
      const ds = draft.steps[startOf.get(k)];
      if (ds?.textVi) out.push(`0 !SNAPLAB STEP "${ds.textVi.replace(/"/g, "'")}"`);
    }
    if (k >= start && k < end && /^\s*0\s+!SNAPLAB\s+STEP\b/i.test(lines[k])) continue;
    out.push(lines[k]);
  }
  return { text: out.join("\n"), report, steps: ranges.length };
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli) {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
  const strict = args.includes("--strict") && args.splice(args.indexOf("--strict"), 1);
  const catalogPath = opt("--catalog", "assets-src/manuals/kit-parts.json");
  const [mpdPath, workDir] = args;
  if (!mpdPath || !workDir) {
    console.error("Usage: node tools/manual-kit/merge-steps.mjs <studio.mpd> work/<model> [--out file] [--catalog file] [--strict]");
    process.exit(1);
  }
  const model = basename(resolve(workDir));
  const outPath = opt("--out", join("assets-src", "ldraw", `${model}.mpd`));
  const read = (p) => JSON.parse(readFileSync(p, "utf8"));
  const { text, report, steps } = merge(readFileSync(mpdPath, "utf8"), read(join(workDir, "steps.draft.json")), read(catalogPath));
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, text);
  for (const r of report) console.log(`${r.step === null ? "MODEL " : `step ${String(r.step).padStart(2)}`}  ${r.problem}`);
  console.log(`→ ${outPath}: ${steps} steps, ${report.length} difference(s) from the manual`);
  if (strict && report.length) process.exit(1);
}
