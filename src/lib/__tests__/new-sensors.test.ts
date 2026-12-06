import * as Blockly from "blockly";
import { describe, expect, it } from "vitest";
import { registerSnapLabBlocks } from "@/lib/blockly/blocks";
import { blocks as B } from "@/lib/blockly/interpreter";
import { generateMicroPython } from "@/lib/blockly/python";
import { evaluateWinCondition } from "@/lib/evaluator/evaluate";
import type { TelemetryFrame } from "@/lib/evaluator/types";
import { getLessonById } from "@/lib/lessons-data/curriculum";
import { isWireFree } from "@/lib/lesson-steps";

const frames = (rows: Record<string, number | string>[], step = 100): TelemetryFrame[] =>
  rows.map((data, i) => ({ receivedAt: 1000 + i * step, data, source: "student" }) as unknown as TelemetryFrame);

function pythonFor(root: ReturnType<typeof B.b>, board: "v1" | "v2") {
  registerSnapLabBlocks();
  const ws = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{ ...root, x: 0, y: 0 }] } }, ws);
    return generateMicroPython(ws, "Test", board);
  } finally {
    ws.dispose();
  }
}

describe("lessons 21-24 are wire-free and have a reachable goal", () => {
  it("use only parts built into the micro:bit", () => {
    for (const id of ["lesson-21", "lesson-22", "lesson-23", "lesson-24"]) expect(isWireFree(getLessonById(id)!), id).toBe(true);
  });

  it("only the microphone lesson needs the V2 board", () => {
    expect(getLessonById("lesson-21")!.board).toBe("v1");
    expect(getLessonById("lesson-22")!.board).toBe("v1");
    expect(getLessonById("lesson-23")!.board).toBe("v1");
    expect(getLessonById("lesson-24")!.board).toBe("v2");
  });

  it("lesson 21 passes with 4 faces and ignores faces outside 1-6", () => {
    const win = getLessonById("lesson-21")!.winCondition;
    expect(evaluateWinCondition(win, frames([1, 2, 3, 4].map((d) => ({ dice_value: d })))).status).toBe("passed");
    expect(evaluateWinCondition(win, frames([0, 7, 8, 9, 1].map((d) => ({ dice_value: d })))).status).toBe("in_progress");
  });

  it("lesson 22 needs the tick held for 2 seconds", () => {
    const win = getLessonById("lesson-22")!.winCondition;
    const flat = (n: number) => Array.from({ length: n }, () => ({ tilt_x_deg: 0, level_ok: 1 }));
    expect(evaluateWinCondition(win, frames(flat(10))).status).toBe("in_progress");
    expect(evaluateWinCondition(win, frames(flat(25))).status).toBe("passed");
  });

  it("lessons 23 and 24 follow their event sequence in order", () => {
    const compass = getLessonById("lesson-23")!.winCondition;
    expect(evaluateWinCondition(compass, frames(["NORTH_OK", "EAST_OK", "SOUTH_OK", "WEST_OK"].map((event) => ({ event })))).status).toBe("passed");
    expect(evaluateWinCondition(compass, frames(["EAST_OK", "NORTH_OK"].map((event) => ({ event })))).status).toBe("in_progress");
    const noise = getLessonById("lesson-24")!.winCondition;
    expect(evaluateWinCondition(noise, frames(["QUIET_SMILE", "LOUD_ALARM", "QUIET_AGAIN"].map((event) => ({ event })))).status).toBe("passed");
  });
});

describe("the new blocks become MicroPython", () => {
  it("shake, random and number on the LEDs", () => {
    const { code } = pythonFor(
      B.b("snaplab_forever", {}, { DO: { block: B.b("snaplab_on_shake", {}, { DO: { block: B.b("snaplab_show_number", {}, { VALUE: { block: B.b("snaplab_random_int", { MIN: 1, MAX: 6 }) } }) } }) } }),
      "v1",
    );
    expect(code).toContain("if was_shaken():");
    expect(code).toContain("show_number(random_int(1, 6))");
    expect(code).toContain('accelerometer.was_gesture("shake")');
    expect(code.match(/while True:/g)).toHaveLength(1);
  });

  it("compass calibration and heading", () => {
    const { code } = pythonFor(B.b("snaplab_calibrate_compass"), "v1");
    expect(code).toContain("compass.calibrate()");
  });

  it("flags the microphone and the logo as unsupported on V1 only", () => {
    const mic = B.b("snaplab_forever", {}, { DO: { block: B.b("snaplab_display_dashboard_value", { LABEL: "mic" }, { VALUE: { block: B.b("snaplab_read_sound_level") } }) } });
    expect(pythonFor(mic, "v1").unsupported).toContain("snaplab_read_sound_level");
    expect(pythonFor(mic, "v2").unsupported).toEqual([]);
    expect(pythonFor(mic, "v2").code).toContain("microphone.sound_level()");
  });
});
