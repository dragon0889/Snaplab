#!/usr/bin/env node
/**
 * Runs the whole pipeline for every model folder under assets-src/manuals (or one with --only):
 *   1. extract.mjs (cut pages)                         — skipped if work/<model>/layout.json exists
 *   2. Claude Code, headless: /manual-to-steps          — skipped if steps.draft.json exists (unless --force)
 *   3. validate.mjs, 4. review.mjs
 * Models are processed one after another, so each run sees the catalogue the previous one grew.
 *
 *   node tools/manual-kit/run-all.mjs [--only pretty-car] [--force] [--budget 2] [--dry]
 *
 * Needs `claude` on PATH, logged in (subscription) or with ANTHROPIC_API_KEY set.
 * Costs are appended to work/run-log.jsonl.
 */
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const root = val("--root", "assets-src/manuals");
const only = val("--only", null);
const budget = val("--budget", null);
const dry = has("--dry"), force = has("--force");
const isWin = process.platform === "win32";

const quote = (a) => (isWin ? `"${a.replace(/"/g, '\\"')}"` : a);
const run = (cmd, argv, opts = {}) => {
  console.log(`$ ${cmd} ${argv.join(" ")}`);
  if (dry) return { status: 0, stdout: "" };
  return spawnSync(cmd, isWin ? argv.map(quote) : argv, { stdio: opts.capture ? ["ignore", "pipe", "inherit"] : "inherit", encoding: "utf8", shell: isWin });
};

mkdirSync("work", { recursive: true });
const models = readdirSync(root)
  .filter((d) => statSync(join(root, d)).isDirectory() && d !== "kit-parts")
  .filter((d) => !only || d === only)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
if (models.length === 0) { console.error(`No model folders in ${root}${only ? ` named ${only}` : ""}`); process.exit(1); }

const summary = [];
for (const model of models) {
  const work = join("work", model);
  console.log(`\n=== ${model} ===`);
  if (!existsSync(join(work, "layout.json")) || force) {
    if (run("node", ["tools/manual-kit/extract.mjs", join(root, model)]).status !== 0) { summary.push([model, "extract failed"]); continue; }
  }
  if (!existsSync(join(work, "steps.draft.json")) || force) {
    const claudeArgs = [
      "-p", `/manual-to-steps ${work.replace(/\\/g, "/")}`,
      "--allowedTools", "Read,Write,Edit,Bash(node tools/manual-kit/validate.mjs *)",
      "--permission-mode", "acceptEdits",
      "--output-format", "json",
    ];
    if (budget) claudeArgs.push("--max-budget-usd", budget);
    const r = run("claude", claudeArgs, { capture: true });
    let cost = null, ok = r.status === 0;
    try { const j = JSON.parse(r.stdout || "{}"); cost = j.total_cost_usd ?? null; ok = ok && !j.is_error; } catch { /* text output */ }
    if (!dry) appendFileSync("work/run-log.jsonl", JSON.stringify({ model, at: new Date().toISOString(), ok, cost }) + "\n");
    if (!ok) { summary.push([model, "claude failed — see output above"]); continue; }
  }
  const v = run("node", ["tools/manual-kit/validate.mjs", work]);
  run("node", ["tools/manual-kit/review.mjs", work]);
  summary.push([model, v.status === 0 ? "ok — open review.html" : "validate errors — open review.html and fix"]);
}
run("node", ["tools/manual-kit/review.mjs", "--catalog"]);
console.log("\nSummary:");
for (const [m, s] of summary) console.log(`  ${m.padEnd(28)} ${s}`);
