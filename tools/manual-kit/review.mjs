#!/usr/bin/env node
/**
 * Step 4 (no AI): writes review pages to open in a browser, so a person checks what Claude read.
 *
 *   node tools/manual-kit/review.mjs work/<model>     → work/<model>/review.html (step by step)
 *   node tools/manual-kit/review.mjs --catalog        → work/catalog.html (every kit part + where it was seen)
 *
 * Pages use relative paths; open them straight from disk.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const args = process.argv.slice(2);
const catalogPath = "assets-src/manuals/kit-parts.json";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const catalog = existsSync(catalogPath) ? read(catalogPath) : { parts: [] };
const byId = new Map(catalog.parts.map((p) => [p.id, p]));
const css = `body{font:14px system-ui,sans-serif;margin:24px;color:#1d2b4f;background:#fbf6ea}h1{font-size:20px}
h2{font-size:16px;margin:28px 0 8px}section{background:#fff;border:1px solid #e6dcc6;border-radius:12px;padding:16px;margin:12px 0}
.panels{display:flex;gap:8px;overflow-x:auto}.panels img{height:180px;border:1px solid #e6dcc6;border-radius:8px}
table{border-collapse:collapse;width:100%}td,th{border-top:1px solid #eee;padding:6px 8px;text-align:left;vertical-align:middle}
td img{max-height:90px;max-width:220px}.high{color:#14804a}.medium{color:#b26b00}.low{color:#c62828}.cand{color:#b26b00}`;

if (args[0] === "--catalog") {
  const outFile = "work/catalog.html";
  const rows = catalog.parts.map((p) => `<tr><td>${p.thumb ? `<img src="${esc(relative("work", p.thumb))}">` : ""}</td>
<td><b>${esc(p.id)}</b><br>${esc(p.nameVi)}</td><td>${esc(p.kind)}</td><td>${esc(p.ldraw ?? "—")}</td><td>${esc(p.color)}</td>
<td>${esc(p.mark ?? "")}</td><td class="${p.status === "confirmed" ? "high" : "cand"}">${esc(p.status)}</td><td>${esc((p.seenIn ?? []).join(", "))}</td></tr>`);
  writeFileSync(outFile, `<!doctype html><meta charset="utf-8"><title>Kit catalogue</title><style>${css}</style>
<h1>Danh mục chi tiết của kit (${catalog.parts.length})</h1><p>Xác nhận: sửa <code>status</code> thành <code>confirmed</code> trong ${esc(catalogPath)}.</p>
<section><table><tr><th>Ảnh</th><th>Chi tiết</th><th>Loại</th><th>LDraw</th><th>Màu</th><th>Số</th><th>Trạng thái</th><th>Gặp ở</th></tr>${rows.join("")}</table></section>`);
  console.log(`→ ${outFile}`);
  process.exit(0);
}

const dir = args[0];
if (!dir) { console.error("Usage: node tools/manual-kit/review.mjs work/<model> | --catalog"); process.exit(1); }
const layout = read(join(dir, "layout.json"));
const draft = existsSync(join(dir, "steps.draft.json")) ? read(join(dir, "steps.draft.json")) : { steps: [] };
const sections = layout.steps.map((ls) => {
  const ds = draft.steps.find((s) => s.step === ls.step) ?? { parts: [] };
  const rows = ls.tiles.map((t) => {
    const p = (ds.parts ?? []).find((x) => x.tile === t.file) ?? {};
    const c = byId.get(p.partId);
    const thumb = c?.thumb ? `<img src="${esc(relative(dir, resolve(c.thumb)))}">` : "";
    return `<tr><td><img src="${esc(t.file)}"></td><td>${thumb}</td><td><b>${esc(c?.nameVi ?? p.partId ?? "?")}</b>
${c?.status === "candidate" ? '<span class="cand"> (chưa xác nhận)</span>' : ""}</td><td>${esc(c?.ldraw ?? "—")}</td>
<td>×${esc(p.qty ?? "?")}</td><td class="${esc(p.confidence)}">${esc(p.confidence ?? "")}${p.note ? `<br><small>${esc(p.note)}</small>` : ""}</td></tr>`;
  });
  return `<section><h2>Bước ${ls.step}: ${esc(ds.textVi ?? "(chưa có)")}</h2>
<div class="panels">${ls.panels.map((p) => `<img src="${esc(p.file)}">`).join("")}</div>
<table><tr><th>Trong sách</th><th>Danh mục</th><th>Chi tiết</th><th>LDraw</th><th>SL</th><th>Độ chắc</th></tr>${rows.join("")}</table></section>`;
});
const open = (draft.openQuestions ?? []).map((q) => `<li>${esc(q)}</li>`).join("");
writeFileSync(join(dir, "review.html"), `<!doctype html><meta charset="utf-8"><title>${esc(layout.model)}</title><style>${css}</style>
<h1>${esc(layout.model)} — ${layout.steps.length} bước</h1>${open ? `<section><b>Câu hỏi mở</b><ul>${open}</ul></section>` : ""}${sections.join("")}`);
console.log(`→ ${join(dir, "review.html")}`);
