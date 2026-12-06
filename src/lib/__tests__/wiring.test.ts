import { describe, expect, it } from "vitest";
import { getSteps, isWireFree } from "@/lib/lesson-steps";
import { SNAPLAB_CURRICULUM } from "@/lib/lessons-data/curriculum";

const lesson = (id: string) => SNAPLAB_CURRICULUM.find((l) => l.id === id)!;

describe("lessons with nothing to plug in", () => {
  it("lessons 1 and 2 are wire free: everything is built into the micro:bit or its Super:bit board", () => {
    expect(isWireFree(lesson("lesson-01"))).toBe(true);
    expect(isWireFree(lesson("lesson-02"))).toBe(true);
  });

  it("a lesson with a cable on a port is not wire free", () => {
    expect(isWireFree(lesson("lesson-04"))).toBe(false);
    expect(isWireFree({ hardwarePorts: [] })).toBe(false);
  });

  it("the wiring step says so in plain words, and keeps its id", () => {
    const step = getSteps(lesson("lesson-01")).find((s) => s.id === "wiring");
    expect(step?.title).toBe("Không cần nối dây!");
    expect(getSteps(lesson("lesson-04")).find((s) => s.id === "wiring")?.title).toBe("Nối dây vào mạch");
  });
});
