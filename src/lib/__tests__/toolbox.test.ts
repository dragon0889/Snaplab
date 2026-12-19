import { describe, expect, it } from "vitest";
import { buildToolbox, flattenToolbox } from "@/lib/blockly/blocks";
import { SNAPLAB_CURRICULUM } from "@/lib/lessons-data/curriculum";

type Category = { kind: string; name: string; contents?: unknown[]; custom?: string };

describe("toolbox categories", () => {
  it("is a category toolbox, so the flyout closes after a drag and keeps the workspace wide", () => {
    for (const lesson of SNAPLAB_CURRICULUM.filter((l) => l.defaultBlocklyBlocks.length > 0)) {
      const toolbox = buildToolbox(lesson.defaultBlocklyBlocks, [], lesson.id) as unknown as { kind: string; contents: Category[] };
      expect(toolbox.kind, lesson.id).toBe("categoryToolbox");
      expect(toolbox.contents.length, lesson.id).toBeGreaterThan(0);
      // Blockly fills a custom category (the Variables drawer) itself.
      for (const category of toolbox.contents) if (!category.custom) expect(category.contents?.length, `${lesson.id} ${category.name}`).toBeGreaterThan(0);
    }
  });

  it("offers every block the lesson lists, in some category", () => {
    for (const lesson of SNAPLAB_CURRICULUM.filter((l) => l.defaultBlocklyBlocks.length > 0)) {
      const offered = new Set(flattenToolbox(buildToolbox(lesson.defaultBlocklyBlocks, [], lesson.id)).map((b) => b.type));
      for (const type of lesson.defaultBlocklyBlocks) expect(offered.has(type), `${lesson.id} ${type}`).toBe(true);
    }
  });

  it("adds a call block for each function the student defined, under Hàm", () => {
    const toolbox = buildToolbox(["procedures_defnoreturn"], ["chay_thang"]) as unknown as { contents: Category[] };
    const functions = toolbox.contents.find((c) => c.name === "Hàm");
    expect(JSON.stringify(functions?.contents)).toContain("procedures_callnoreturn");
  });
});
