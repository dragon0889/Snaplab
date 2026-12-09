import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { anchorPose, parseAssemblySteps, stepOfBuildingStep } from "@/lib/assembly/steps";
import { anchorNameVi, partNameVi } from "@/lib/assembly/part-names";

const real = () => parseAssemblySteps(JSON.parse(readFileSync("public/models/lesson-05.steps.json", "utf8")));

describe("parseAssemblySteps", () => {
  it("reads the packed barrier model: 4 steps, texts, parts and anchors", () => {
    const model = real();
    expect(model.stepCount).toBe(4);
    expect(model.steps.map((s) => s.step)).toEqual([1, 2, 3, 4]);
    expect(model.steps.every((s) => s.textVi && s.textVi.length > 0)).toBe(true);
    expect(model.steps.flatMap((s) => s.anchors.map((a) => a.name))).toEqual(["sonar", "servo1", "board"]);
  });

  it("every part and anchor of the barrier has a student-facing name", () => {
    for (const step of real().steps) {
      for (const p of step.parts) expect(partNameVi(p.part), p.part).not.toMatch(/^Chi tiết/);
      for (const a of step.anchors) expect(anchorNameVi(a.name), a.name).not.toBe(a.name);
    }
  });

  it("rejects a broken file instead of drawing it wrongly", () => {
    expect(() => parseAssemblySteps(null)).toThrow();
    expect(() => parseAssemblySteps({ steps: [] })).toThrow(/no steps/);
    expect(() => parseAssemblySteps({ steps: [{ anchors: [{ name: "x", positionLdu: [1, 2], rotation: [] }] }] })).toThrow(/anchor/);
  });
});

describe("anchorPose", () => {
  it("turns LDraw (-Y up, front +Z) into the scene (+Y up, front +Z, X mirrored) in centimetres", () => {
    const pose = anchorPose({ positionLdu: [40, -64, 40], rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1] });
    expect(pose.position[0]).toBeCloseTo(-1.6);
    expect(pose.position[1]).toBeCloseTo(2.56);
    expect(pose.position[2]).toBeCloseTo(1.6);
  });

  it("an upright part with no rotation ends up turned half a turn about the vertical axis", () => {
    const { rotation } = anchorPose({ positionLdu: [0, 0, 0], rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1] });
    expect(rotation).toEqual([-1, 0, 0, 0, 1, 0, 0, 0, -1].map((v) => v + 0));
  });
});

describe("stepOfBuildingStep", () => {
  it("is 1-based and defaults to 1", () => {
    expect([stepOfBuildingStep(0), stepOfBuildingStep(3), stepOfBuildingStep(undefined), stepOfBuildingStep(-1)]).toEqual([1, 4, 1, 1]);
  });
});
