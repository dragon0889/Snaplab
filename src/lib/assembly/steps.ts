/**
 * The data the 3D assembly step reads: `public/models/<lesson>.steps.json`, written by scripts/ldraw/pack-ldraw.mjs.
 * Everything here is pure (no three.js) so it can be tested without a browser.
 */

export interface AssemblyAnchor {
  /** "servo1", "sonar", "board" ... (the part of the file name after "ANCHOR_"). */
  name: string;
  /** Position in LDU (1 LDU = 0.4 mm), LDraw axes: -Y is up. */
  positionLdu: [number, number, number];
  /** 3x3 rotation, row by row. */
  rotation: number[];
}

export interface AssemblyStep {
  /** 1-based. */
  step: number;
  textVi: string | null;
  parts: { part: string; qty: number }[];
  anchors: AssemblyAnchor[];
}

export interface AssemblySteps {
  model: string;
  stepCount: number;
  steps: AssemblyStep[];
}

/** 1 LDU in centimetres: the 3D scenes of SnapLab are measured in cm. */
export const LDU_CM = 0.04;
/** A new part falls in from this high (cm). */
export const DROP_CM = 3;

const isNumbers = (v: unknown, n: number): v is number[] => Array.isArray(v) && v.length === n && v.every((x) => typeof x === "number" && Number.isFinite(x));

/** Checks a parsed steps.json. Throws a readable error so a broken file is reported instead of drawn wrongly. */
export function parseAssemblySteps(json: unknown): AssemblySteps {
  const root = json as Partial<AssemblySteps> | null;
  if (!root || typeof root !== "object" || !Array.isArray(root.steps)) throw new Error("steps.json: missing steps");
  const steps = root.steps.map((s, i): AssemblyStep => {
    if (!s || typeof s !== "object") throw new Error(`steps.json: step ${i + 1} is not an object`);
    const anchors = (Array.isArray(s.anchors) ? s.anchors : []).map((a: AssemblyAnchor) => {
      if (!a || typeof a.name !== "string" || !isNumbers(a.positionLdu, 3) || !isNumbers(a.rotation, 9)) {
        throw new Error(`steps.json: bad anchor in step ${i + 1}`);
      }
      return { name: a.name, positionLdu: a.positionLdu, rotation: a.rotation };
    });
    return {
      step: i + 1,
      textVi: typeof s.textVi === "string" ? s.textVi : null,
      parts: Array.isArray(s.parts) ? s.parts.map((p) => ({ part: String(p.part), qty: Number(p.qty) || 1 })) : [],
      anchors,
    };
  });
  if (steps.length === 0) throw new Error("steps.json: no steps");
  return { model: String(root.model ?? ""), stepCount: steps.length, steps };
}

/**
 * Where an electronic part goes in the scene. The LDraw model is turned half a turn about Z so that LDraw's -Y
 * (up) becomes +Y and the front (+Z) still faces the viewer; this applies the same turn to the anchor.
 * An electronic part is drawn upright, front along +X ("canvas axes"), which is LDraw's frame turned half a turn
 * about X: so its rotation is `D · R · M` with D = diag(-1,-1,1) and M = diag(1,-1,-1).
 * Returns the position (cm) and a row-by-row 3x3 rotation.
 */
export function anchorPose(anchor: Pick<AssemblyAnchor, "positionLdu" | "rotation">): { position: [number, number, number]; rotation: number[] } {
  const [x, y, z] = anchor.positionLdu;
  const d = [-1, -1, 1];
  const m = [1, -1, -1];
  const rotation = anchor.rotation.map((value, k) => d[Math.floor(k / 3)] * value * m[k % 3] + 0);
  return { position: [-x * LDU_CM, -y * LDU_CM, z * LDU_CM], rotation };
}

/** Step the part belongs to, from LDrawLoader's 0-based `buildingStep`. Never below 1. */
export const stepOfBuildingStep = (buildingStep: unknown): number => (typeof buildingStep === "number" && buildingStep >= 0 ? buildingStep + 1 : 1);
