import { describe, expect, it } from "vitest";
import { BOARD_FEATURES } from "@/lib/hardware/boards";
import { SNAPLAB_CURRICULUM } from "@/lib/lessons-data/curriculum";

/** Lessons that need the built-in speaker even though their level would put them on V1. */
const NEEDS_V2_EARLY = new Set(["lesson-02", "course-14", "course-15", "course-18"]);

describe("lesson boards", () => {
  it("puts levels 1-2 on micro:bit V1 and levels 3-4 on V2, except the lessons that need sound", () => {
    for (const lesson of SNAPLAB_CURRICULUM) {
      const expected = lesson.level >= 3 || NEEDS_V2_EARLY.has(lesson.id) ? "v2" : "v1";
      expect(lesson.board, lesson.id).toBe(expected);
    }
  });

  it("never asks a V1 lesson for the built-in speaker", () => {
    for (const lesson of SNAPLAB_CURRICULUM.filter((l) => !BOARD_FEATURES[l.board].speaker)) {
      for (const port of lesson.hardwarePorts) {
        expect(port.pinInfo.microbit, `${lesson.id} ${port.port}`).not.toMatch(/speaker/i);
      }
    }
  });
});
