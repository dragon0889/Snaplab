import { describe, expect, it } from "vitest";
import { SNAPLAB_CURRICULUM, getLessonById } from "@/lib/lessons-data/curriculum";
import {
  DEFAULT_KIT,
  enabledKits,
  isKitVisible,
  isSuperkitEnabled,
  lessonTabOf,
  lessonTabOptions,
  nextLessonInKit,
  parseLessonTab,
  visibleLessons,
  type KitId,
} from "@/lib/lessons-data/kits";
import { isWireFree, stepStatus, type StepProgress } from "@/lib/lesson-steps";

const OFF = enabledKits(false);
const ON = enabledKits(true);

const lesson = (id: string, kit: KitId) => ({ id, kit });
const SAMPLE = [lesson("a", "snaplab"), lesson("sk-1", "yahboom-superkit"), lesson("b", "snaplab"), lesson("sk-2", "yahboom-superkit")];

describe("which kits are enabled", () => {
  it("shows the four released kits while the flag is off", () => {
    expect(OFF).toEqual(["snaplab", "wom-sensor", "microbit-course", "microbit-projects"]);
  });

  it("adds the Super Kit when the flag is on, after the default kit", () => {
    expect(ON).toEqual(["snaplab", "wom-sensor", "microbit-course", "microbit-projects", "yahboom-superkit"]);
  });

  it("reads NEXT_PUBLIC_ENABLE_SUPERKIT: only the exact value 1 turns it on", () => {
    const original = process.env.NEXT_PUBLIC_ENABLE_SUPERKIT;
    try {
      for (const [value, expected] of [["1", true], ["0", false], ["true", false], ["", false], [undefined, false]] as const) {
        if (value === undefined) delete process.env.NEXT_PUBLIC_ENABLE_SUPERKIT;
        else process.env.NEXT_PUBLIC_ENABLE_SUPERKIT = value;
        expect(isSuperkitEnabled(), String(value)).toBe(expected);
        expect(enabledKits().includes("yahboom-superkit"), String(value)).toBe(expected);
      }
    } finally {
      if (original === undefined) delete process.env.NEXT_PUBLIC_ENABLE_SUPERKIT;
      else process.env.NEXT_PUBLIC_ENABLE_SUPERKIT = original;
    }
  });
});

describe("parseLessonTab reads ?kit=", () => {
  it("accepts the three tabs", () => {
    expect(parseLessonTab("superbit")).toBe("superbit");
    expect(parseLessonTab("microbit")).toBe("microbit");
    expect(parseLessonTab("wom-sensor")).toBe("wom-sensor");
  });

  it("ignores unknown values and means 'all' (null)", () => {
    for (const value of ["nope", "snaplab", "yahboom-superkit", "", undefined, null]) expect(parseLessonTab(value)).toBeNull();
  });

  it("takes the first value when the parameter is repeated", () => {
    expect(parseLessonTab(["microbit", "wom-sensor"])).toBe("microbit");
  });
});

describe("visibleLessons", () => {
  const ids = (lessons: { id: string }[]) => lessons.map((l) => l.id);

  it("hides Super Kit lessons while the flag is off, keeping the order", () => {
    expect(ids(visibleLessons(SAMPLE, OFF))).toEqual(["a", "b"]);
  });

  it("shows every lesson when the flag is on and no filter is chosen", () => {
    expect(ids(visibleLessons(SAMPLE, ON))).toEqual(["a", "sk-1", "b", "sk-2"]);
  });

  it("narrows to one kit when the flag is on", () => {
    expect(ids(visibleLessons(SAMPLE, ON, "yahboom-superkit"))).toEqual(["sk-1", "sk-2"]);
    expect(ids(visibleLessons(SAMPLE, ON, "snaplab"))).toEqual(["a", "b"]);
  });

  it("never leaks a hidden kit through the filter", () => {
    expect(visibleLessons(SAMPLE, OFF, "yahboom-superkit")).toEqual([]);
  });
});

describe("lessonTabOptions (the chips above the list)", () => {
  it("offers the basic guide, the two kit tabs and the projects, with no all-lessons chip", () => {
    const options = lessonTabOptions(null);
    expect(options.map((o) => o.label)).toEqual(["Hướng dẫn cơ bản", "Microbit và mô hình cơ bản", "Microbit và mô hình nâng cao", "Các dự án với microbit"]);
    expect(options.map((o) => o.href)).toEqual(["/lessons?kit=microbit-course", "/lessons?kit=superbit", "/lessons?kit=wom-sensor", "/lessons?kit=microbit"]);
  });

  it("marks exactly the active chip, and every href round-trips", () => {
    expect(lessonTabOptions("wom-sensor").map((o) => o.active)).toEqual([false, false, true, false]);
    expect(lessonTabOptions(null).map((o) => o.active)).toEqual([true, false, false, false]);
    for (const option of lessonTabOptions(null)) {
      expect(parseLessonTab(new URL(option.href, "http://x").searchParams.get("kit"))).toBe(option.tab);
    }
  });
});

describe("nextLessonInKit (the 'Bài tiếp' button)", () => {
  it("stays inside the kit: the next SnapLab lesson skips Super Kit lessons in between", () => {
    expect(nextLessonInKit(SAMPLE, SAMPLE[0], ON)?.id).toBe("b");
    expect(nextLessonInKit(SAMPLE, SAMPLE[1], ON)?.id).toBe("sk-2");
  });

  it("is null at the end of a kit", () => {
    expect(nextLessonInKit(SAMPLE, SAMPLE[2], ON)).toBeNull();
    expect(nextLessonInKit(SAMPLE, SAMPLE[3], ON)).toBeNull();
  });

  it("is null for a lesson of a kit that is switched off", () => {
    expect(nextLessonInKit(SAMPLE, SAMPLE[1], OFF)).toBeNull();
  });
});

describe("the real curriculum", () => {
  it("lessons 6, 7, 9, 16, 17 and 25-28 are World of Module, the other lessons up to 24 are 'snaplab'", () => {
    const wom = [6, 7, 9, 16, 17];
    const id = (n: number) => `lesson-${String(n).padStart(2, "0")}`;
    const snaplab = SNAPLAB_CURRICULUM.filter((l) => l.kit === DEFAULT_KIT);
    // The array is grouped by level, so lesson order differs from numbering: compare as sets.
    expect(snaplab.map((l) => l.id).sort()).toEqual(Array.from({ length: 24 }, (_, i) => i + 1).filter((n) => !wom.includes(n)).map(id));
    expect(SNAPLAB_CURRICULUM.filter((l) => l.kit === "wom-sensor").map((l) => l.id).sort()).toEqual([...wom, 25, 26, 27, 28].map(id));
    expect(SNAPLAB_CURRICULUM.filter((l) => l.kit === "yahboom-superkit").map((l) => l.id)).toEqual(["superkit-pretty-car"]);
  });

  it("with the flag off, students see the 28 SnapLab lessons, the 34 course lessons and the 12 projects, and the Super Kit lesson is not found", () => {
    const visible = visibleLessons(SNAPLAB_CURRICULUM, OFF);
    expect(visible).toHaveLength(74);
    expect(visible.some((l) => l.id === "superkit-pretty-car")).toBe(false);
    const draft = getLessonById("superkit-pretty-car")!;
    expect(isKitVisible(draft.kit, OFF)).toBe(false);
    expect(isKitVisible(draft.kit, ON)).toBe(true);
  });

  it("the last SnapLab lesson has no 'Bài tiếp' even though the Super Kit lesson follows it in the array", () => {
    const last = getLessonById("lesson-24")!;
    expect(nextLessonInKit(SNAPLAB_CURRICULUM, last, OFF)).toBeNull();
    expect(nextLessonInKit(SNAPLAB_CURRICULUM, last, ON)).toBeNull();
  });
});

describe("lessonTabOf (which tab a lesson is listed under)", () => {
  it("splits the released lessons 20 / 11 / 9 / 34 and numbers each tab from 1", () => {
    const numbers: Record<string, number[]> = { microbit: [], superbit: [], "wom-sensor": [], "microbit-course": [] };
    for (const l of visibleLessons(SNAPLAB_CURRICULUM, OFF)) numbers[lessonTabOf(l.kit, isWireFree(l))].push(l.lessonNumber);
    for (const list of Object.values(numbers)) list.sort((a, b) => a - b);
    expect(numbers.microbit).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(numbers.superbit).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(numbers["wom-sensor"]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(numbers["microbit-course"]).toEqual(Array.from({ length: 34 }, (_, i) => i + 1));
  });
});

describe("the draft lesson superkit-pretty-car", () => {
  const draft = getLessonById("superkit-pretty-car")!;
  const nothing: StepProgress = {
    visited: new Set(["intro", "lego3d", "wiring", "blockly", "sim"]),
    legoStepReached: 99,
    wiringConfirmed: true,
    blockCount: 9,
    blocksChecked: true,
    completed: true,
  };

  it("is a Super Kit draft with the 10 build steps of the manual", () => {
    expect(draft.kit).toBe("yahboom-superkit");
    expect(draft.draft).toBe(true);
    expect(draft.legoStepCount).toBe(10);
  });

  it("wiring, programming and the trial are 'Sắp có' and can never be ticked, whatever the student does", () => {
    for (const step of ["wiring", "blockly", "sim"] as const) {
      expect(stepStatus(step, draft, nothing), step).toBe("soon");
    }
  });

  it("the build step is real already: it follows the maker's manual", () => {
    expect(draft.manual).toBe("pretty-car");
    expect(stepStatus("lego3d", draft, nothing)).not.toBe("soon");
  });

  it("a finished lesson is not a draft: the same lesson without the flag ticks its steps", () => {
    const real = { ...draft, draft: undefined };
    expect(stepStatus("wiring", real, nothing)).toBe("done");
    expect(stepStatus("sim", real, nothing)).toBe("done");
  });
});
