import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SNAPLAB_CURRICULUM } from "@/lib/lessons-data/curriculum";
import { parseManual } from "@/lib/assembly/manual";
import { getSteps } from "@/lib/lesson-steps";

const publicDir = join(process.cwd(), "public");
const load = (model: string) => parseManual(JSON.parse(readFileSync(join(publicDir, "manuals", model, "steps.json"), "utf8")));

describe("lessons that follow a maker's manual", () => {
  const lessons = SNAPLAB_CURRICULUM.filter((l) => l.manual);

  it("every Super:bit lesson has a ready model from the Super Kit or WOM Sensor Kit book", () => {
    const byId = Object.fromEntries(lessons.map((l) => [l.id, l.manual]));
    expect(byId).toEqual({
      "lesson-04": "ultrasonic-handheld-rangefinder",
      "lesson-05": "auto-door",
      "lesson-06": "wom-flying-penguin",
      "lesson-07": "wom-ufo-catcher",
      "lesson-08": "oscillating-fan",
      "lesson-09": "wom-sunflower",
      "lesson-10": "pretty-car",
      "lesson-11": "pretty-car-avoid",
      "lesson-12": "pretty-car-avoid",
      "lesson-13": "rocker-transporter",
      "lesson-14": "pretty-car",
      "lesson-15": "temperature-controlled-fan",
      "lesson-16": "wom-rotating-rangefinder",
      "lesson-17": "wom-interactive-box",
      "lesson-19": "pretty-car-avoid",
      "lesson-20": "pretty-car-avoid",
      "superkit-pretty-car": "pretty-car",
    });
  });

  it("each manual is published, its step count matches the lesson, and every picture exists", () => {
    for (const lesson of lessons) {
      const manual = load(lesson.manual!);
      expect(lesson.requiresLegoAssembly, lesson.id).toBe(true);
      expect(manual.stepCount, lesson.id).toBe(lesson.legoStepCount);
      for (const step of manual.steps) {
        expect(step.textVi.length, `${lesson.id} step ${step.step}`).toBeGreaterThan(0);
        for (const url of [...step.panels, ...step.parts.map((p) => p.image), ...(step.partsImage ? [step.partsImage] : [])]) {
          expect(url.startsWith(`/manuals/${lesson.manual}/`), url).toBe(true);
          expect(existsSync(join(publicDir, url)), url).toBe(true);
        }
      }
    }
  });

  it("the build step is called 'Lắp ráp' for them", () => {
    for (const lesson of lessons) expect(getSteps(lesson).find((s) => s.id === "lego3d")?.label, lesson.id).toBe("Lắp ráp");
  });

  it("both cars have two wheels", () => {
    for (const model of ["pretty-car", "pretty-car-avoid"]) {
      const wheels = load(model).steps.flatMap((s) => s.parts).filter((p) => p.id === "yb-wheel-black");
      expect(wheels.reduce((n, p) => n + p.qty, 0), model).toBe(2);
    }
  });
});

describe("parseManual", () => {
  it("rejects a step without pictures", () => {
    expect(() => parseManual({ steps: [] })).toThrow();
    expect(() => parseManual({ steps: [{ textVi: "x", panels: [] }] })).toThrow(/pictures/);
  });
});
