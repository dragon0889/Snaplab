import { test } from "node:test";
import assert from "node:assert/strict";
import { validate } from "../validate.mjs";

const layout = { steps: [
  { step: 1, tiles: [{ file: "tiles/s01-t1.png" }, { file: "tiles/s01-t2.png" }] },
  { step: 2, tiles: [{ file: "tiles/s02-t1.png" }] },
] };
const catalog = { parts: [{ id: "pin-black", status: "confirmed" }, { id: "beam-7", status: "candidate" }] };
const good = { steps: [
  { step: 1, textVi: "Cắm chốt", parts: [
    { tile: "tiles/s01-t1.png", partId: "pin-black", qty: 8, confidence: "high" },
    { tile: "tiles/s01-t2.png", partId: "beam-7", qty: 1, confidence: "medium", note: "số ⑦ mờ" } ] },
  { step: 2, textVi: "Lắp thanh", parts: [{ tile: "tiles/s02-t1.png", partId: null, qty: 2, confidence: "low" }] },
] };

test("a complete draft passes with warnings for candidates, medium/low confidence and unknown parts", () => {
  const r = validate(layout, good, catalog);
  assert.deepEqual(r.errors, []);
  assert.equal(r.warnings.length, 4);
});

test("missing tiles, unknown ids and bad quantities are errors", () => {
  const bad = structuredClone(good);
  bad.steps[0].parts.pop();
  bad.steps[1].parts[0].partId = "nope";
  bad.steps[1].parts[0].qty = 0;
  const r = validate(layout, bad, catalog);
  assert.equal(r.errors.length, 3);
});
