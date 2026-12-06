import * as Blockly from "blockly";
import { describe, expect, it } from "vitest";
import { registerSnapLabBlocks } from "@/lib/blockly/blocks";
import { blocks as B, createOutputs, execute, type ExecContext } from "@/lib/blockly/interpreter";
import { generateMicroPython } from "@/lib/blockly/python";
import { SNAPLAB_CURRICULUM } from "@/lib/lessons-data/curriculum";

const SENSING = /^snaplab_(read_|on_|ai_)/;
const REPEATING = new Set(["snaplab_forever", "controls_repeat_ext", "controls_for"]);

describe("every lesson can repeat", () => {
  it("a lesson that reads a sensor or waits for an event offers forever, repeat or count", () => {
    for (const lesson of SNAPLAB_CURRICULUM) {
      const blocks = lesson.defaultBlocklyBlocks;
      if (!blocks.some((t) => SENSING.test(t))) continue;
      expect(blocks.some((t) => REPEATING.has(t)), lesson.id).toBe(true);
    }
  });
});

describe("snaplab_forever", () => {
  const program = B.b("snaplab_forever", {}, { DO: { block: B.b("snaplab_play_beep") } });

  it("runs its body again and again until the program is stopped", () => {
    const out = createOutputs();
    const ctx: ExecContext = { inputs: () => ({ light: 0, temp: 0, distance: 0 }), out, now: () => 0, changed: () => undefined };
    const run = execute([program], ctx);
    for (let i = 0; i < 6; i++) expect(run.next().done).toBe(false);
    expect(out.beepCount).toBeGreaterThanOrEqual(5);
  });

  it("becomes a single while True loop in MicroPython", () => {
    registerSnapLabBlocks();
    const ws = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{ ...program, x: 0, y: 0 }] } }, ws);
      const { code } = generateMicroPython(ws, "Test", "v1");
      expect(code.match(/while True:/g)).toHaveLength(1);
      expect(code).toContain("beep()");
    } finally {
      ws.dispose();
    }
  });
});
