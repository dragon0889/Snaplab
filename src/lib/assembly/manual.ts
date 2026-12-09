/**
 * A maker's building manual published for the web by tools/manual-kit/publish.mjs: public/manuals/<model>/steps.json.
 * Pure data helpers (no React) so they can be tested without a browser.
 */

export interface ManualPart {
  id: string;
  nameVi: string;
  qty: number;
  /** URL of the part's picture from the manual's parts box. */
  image: string;
}

export interface ManualStep {
  step: number;
  textVi: string;
  /** URLs of the step's frames, in order: loose parts, being fitted, fitted. */
  panels: string[];
  parts: ManualPart[];
  /** Picture of the manual's parts box, for manuals whose parts are not listed one by one (WOM Sensor Kit). */
  partsImage?: string;
}

export interface Manual {
  model: string;
  source: string;
  stepCount: number;
  steps: ManualStep[];
}

export const manualUrl = (model: string): string => `/manuals/${model}/steps.json`;

/** Checks a parsed steps.json; throws a readable error for a broken file. */
export function parseManual(json: unknown): Manual {
  const root = json as Partial<Manual> | null;
  if (!root || typeof root !== "object" || !Array.isArray(root.steps) || root.steps.length === 0) throw new Error("manual: no steps");
  const steps = root.steps.map((s, i): ManualStep => {
    if (!s || !Array.isArray(s.panels) || s.panels.length === 0 || !s.panels.every((p) => typeof p === "string")) {
      throw new Error(`manual: step ${i + 1} has no pictures`);
    }
    return {
      step: i + 1,
      textVi: typeof s.textVi === "string" ? s.textVi : "",
      panels: s.panels,
      parts: (Array.isArray(s.parts) ? s.parts : []).map((p) => ({ id: String(p.id), nameVi: String(p.nameVi), qty: Number(p.qty) || 1, image: String(p.image) })),
      ...(typeof s.partsImage === "string" ? { partsImage: s.partsImage } : {}),
    };
  });
  return { model: String(root.model ?? ""), source: String(root.source ?? ""), stepCount: steps.length, steps };
}
