// node --test tools/manual-kit/test
// A synthetic page in the Yahboom layout: a parts list above three framed panels, then a second row whose
// parts list sits above the middle panel. The real pages (1.2 Pretty car, pages 13–15) were checked by hand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzePage, groupSteps, splitTiles } from "../lib/layout.mjs";
import { readFileSync } from "node:fs";

const profile = JSON.parse(readFileSync(new URL("../profiles/yahboom.json", import.meta.url), "utf8"));
const FILL = profile.callout.fillColor, BORDER = profile.panel.borderColor;

function page(w = 3248, h = 2480) {
  const data = new Uint8Array(w * h * 4).fill(255);
  const rect = (x, y, rw, rh, c) => {
    for (let yy = y; yy < y + rh; yy++)
      for (let xx = x; xx < x + rw; xx++) { const i = (yy * w + xx) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; }
  };
  const frame = (x, y, rw, rh, c, t = 8) => { rect(x, y, rw, t, c); rect(x, y + rh - t, rw, t, c); rect(x, y, t, rh, c); rect(x + rw - t, y, t, rh, c); };
  /** A parts list with n parts: a tall dark icon + a short "×N" block at its lower right. */
  const partsList = (x, y, n, gapToQty = 6, s = 1) => {
    const q = (v) => Math.round(v * s);
    rect(x, y, q(60 + n * 220), q(200), FILL);
    for (let k = 0; k < n; k++) {
      const ix = x + q(30 + k * 220);
      rect(ix, y + q(30), q(120), q(140), [40, 60, 200]);
      rect(ix + q(120 + gapToQty), y + q(120), q(40), q(40), [60, 60, 60]);
    }
  };
  return { img: { width: w, height: h, data }, rect, frame, partsList };
}

test("finds panels in reading order and attaches each parts list to the panel below it", () => {
  const p = page();
  p.partsList(124, 260, 4);
  [124, 1176, 2220].forEach((x) => p.frame(x, 536, 908, 672, BORDER));
  p.partsList(1172, 1288, 3, 40); // "×N" drifted 40 px away from its icon: must stay one part
  [124, 1176, 2220].forEach((x) => p.frame(x, 1560, 908, 676, BORDER));
  const r = analyzePage(p.img, profile);
  assert.equal(r.panels.length, 6);
  assert.deepEqual(r.panels.map((q) => [q.row, q.col]), [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]]);
  assert.deepEqual(r.callouts.map((c) => [c.panelIndex, c.tiles.length]), [[0, 4], [4, 3]]);
  assert.ok(r.callouts[1].tiles.every((t) => t.qty !== null));
});

test("groups panels into steps across pages", () => {
  const steps = groupSteps([
    { panels: [{}, {}, {}, {}, {}, {}], callouts: [{ panelIndex: 0 }, { panelIndex: 3 }] },
    { panels: [{}, {}, {}], callouts: [{ panelIndex: 1 }] },
  ]);
  assert.deepEqual(steps.map((s) => s.panels.map((q) => `${q.page}.${q.index}`)), [
    ["0.0", "0.1", "0.2"],
    ["0.3", "0.4", "0.5", "1.0"], // the first panel of page 2 still belongs to the previous step
    ["1.1", "1.2"],
  ]);
});

test("ignores an empty badge of the parts-list colour (the title marker)", () => {
  const p = page();
  p.rect(120, 76, 240, 108, FILL);
  p.frame(124, 536, 908, 672, BORDER);
  assert.equal(analyzePage(p.img, profile).callouts.length, 0);
});

test("works on a half-size scan", () => {
  const p = page(1624, 1240);
  p.partsList(62, 130, 2, 6, 0.5);
  p.frame(62, 380, 454, 336, BORDER, 4);
  const r = analyzePage(p.img, profile);
  assert.equal(r.panels.length, 1);
  assert.equal(r.callouts[0].tiles.length, 2);
});

test("splitTiles separates neighbouring parts", () => {
  const p = page();
  p.partsList(100, 100, 5);
  assert.equal(splitTiles(p.img, [100, 100, 60 + 5 * 220, 200], FILL).length, 5);
});
