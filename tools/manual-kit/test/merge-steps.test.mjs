import { test } from "node:test";
import assert from "node:assert/strict";
import { merge } from "../merge-steps.mjs";

const catalog = { parts: [
  { id: "yb-pin-black", ldraw: "2780", nameVi: "Chốt đen" },
  { id: "yb-beam-azure-15", ldraw: "32278", nameVi: "Thanh 15" },
  { id: "yb-motor-red", ldraw: null, anchor: "motorA", nameVi: "Động cơ" },
] };
const draft = { steps: [
  { step: 1, textVi: "Cắm 2 chốt vào thanh 15 lỗ", parts: [
    { tile: "t1", partId: "yb-pin-black", qty: 2 }, { tile: "t2", partId: "yb-beam-azure-15", qty: 1 } ] },
  { step: 2, textVi: "Gắn động cơ", parts: [{ tile: "t3", partId: "yb-motor-red", qty: 1 }] },
] };
const studio = [
  "0 FILE car.ldr",
  "1 4 0 0 0 1 0 0 0 1 0 0 0 1 32278.dat",
  "1 0 10 0 0 1 0 0 0 1 0 0 0 1 2780.dat",
  "1 0 30 0 0 1 0 0 0 1 0 0 0 1 2780.dat",
  "0 STEP",
  "1 16 0 -40 0 1 0 0 0 1 0 0 0 1 ANCHOR_motorA.ldr",
  "0 STEP",
  "0 NOFILE",
  "0 FILE ANCHOR_motorA.ldr",
].join("\n");

test("a model that matches the manual gets the step texts and no differences", () => {
  const r = merge(studio, draft, catalog);
  assert.deepEqual(r.report, []);
  assert.equal(r.steps, 2);
  const lines = r.text.split("\n");
  assert.equal(lines[1], '0 !SNAPLAB STEP "Cắm 2 chốt vào thanh 15 lỗ"');
  assert.equal(lines[lines.indexOf("0 STEP") + 1], '0 !SNAPLAB STEP "Gắn động cơ"');
});

test("reports wrong quantities, extra parts, a missing anchor and a step count mismatch", () => {
  const wrong = studio
    .replace("1 0 30 0 0 1 0 0 0 1 0 0 0 1 2780.dat", "1 0 30 0 0 1 0 0 0 1 0 0 0 1 3001.dat")
    .replace("1 16 0 -40 0 1 0 0 0 1 0 0 0 1 ANCHOR_motorA.ldr\n", "");
  const r = merge(wrong + "\n", { steps: [...draft.steps, { step: 3, textVi: "x", parts: [] }] }, catalog);
  const problems = r.report.map((x) => x.problem);
  assert.ok(problems.some((p) => p.includes("2780: manual 2, model 1")));
  assert.ok(problems.some((p) => p.startsWith("3001 ×1")));
  assert.ok(problems.some((p) => p.includes("ANCHOR_motorA")));
  assert.ok(problems.some((p) => p.includes("the model has 2 steps, the manual 3")));
});

test("running twice does not duplicate the step text", () => {
  const once = merge(studio, draft, catalog).text;
  const twice = merge(once, draft, catalog).text;
  assert.equal(twice.split("!SNAPLAB STEP").length, once.split("!SNAPLAB STEP").length);
});
