import { describe, expect, it } from "vitest";
import { blocks as B, demoProgram, extractStacks, usesEventRuntime } from "@/lib/blockly/interpreter";

describe("demoProgram", () => {
  it("with no blocks is an empty workspace, so the hook can inspect it", () => {
    expect(extractStacks(demoProgram())).toEqual([]);
    expect(usesEventRuntime(extractStacks(demoProgram()))).toBe(false);
  });

  it("chains its blocks into one stack", () => {
    const stacks = extractStacks(demoProgram(B.b("snaplab_on_start"), B.b("snaplab_forever")));
    expect(stacks).toHaveLength(1);
    expect(stacks[0].next?.block?.type).toBe("snaplab_forever");
  });
});

describe("extractStacks", () => {
  it("skips empty entries in a saved workspace", () => {
    const state = { blocks: { blocks: [undefined, B.b("snaplab_on_start")] } } as unknown as Parameters<typeof extractStacks>[0];
    expect(extractStacks(state).map((s) => s.type)).toEqual(["snaplab_on_start"]);
  });
});
