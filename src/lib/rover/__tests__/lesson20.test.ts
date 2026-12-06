import * as Blockly from "blockly";
import { describe, expect, it } from "vitest";
import { buildToolbox, registerSnapLabBlocks } from "@/lib/blockly/blocks";
import { generateMicroPython } from "@/lib/blockly/python";
import {
  countBlocks, createOutputs, execute, extractStacks, type SerializedWorkspace,
} from "@/lib/blockly/interpreter";
import { evaluateWinCondition } from "@/lib/evaluator/evaluate";
import type { EvalResult, TelemetryFrame } from "@/lib/evaluator/types";
import { getLessonById } from "@/lib/lessons-data/curriculum";
import { parkingProgram, ROVER_DEMOS, singleSpeedParkingProgram } from "@/lib/lessons-data/rover-demos";
import { createRng, createWorld, getArena, roverFrame, sonarCm, stepWorld, type RoverBoard } from "..";

const lesson = getLessonById("lesson-20")!;
const rover = lesson.rover!;
const win = lesson.winCondition;
const [WINDOW_LO, WINDOW_HI] = rover.parkWindowCm!;
const TICK_S = 0.01;
const FRAME_MS = 100;

interface RunOptions {
  board: RoverBoard;
  seed: number;
  /** Random delay between the program deciding and the wheels reacting. */
  latencyMs?: [number, number];
  maxSimS?: number;
  /** Stop the run this long after the lesson is passed (the app stops the program 1.5 s after a pass). */
  stopAfterPassS?: number;
  /** Keep going for the whole `maxSimS` even if the lesson is passed. */
  runToEnd?: boolean;
}

interface RunResult {
  frames: TelemetryFrame[];
  passedAtS: number | null;
  collisions: number;
  final: EvalResult;
  programEnded: boolean;
  /** Seconds of sim time actually simulated. */
  simS: number;
}

/**
 * Runs a Blockly program headless, the way the Rover Arena stage does: interpreter steps on timers, physics at a fixed
 * step, one telemetry frame every 100 ms. Sonar noise is on. The wheels react `latencyMs` after the program set them.
 */
function runProgram(workspace: SerializedWorkspace, options: RunOptions): RunResult {
  const { board, seed, latencyMs, maxSimS = 60, stopAfterPassS = 2, runToEnd = false } = options;
  const world = createWorld({ arena: getArena(rover.arena), start: rover.start, board, seed, sonarNoise: true });
  const latencyRng = createRng(seed * 7919 + 13);
  const latency = () => (latencyMs ? latencyMs[0] + latencyRng() * (latencyMs[1] - latencyMs[0]) : 0);

  let nowMs = 0;
  let sonar = sonarCm(world, world.servoDeg);
  const out = createOutputs();
  const gen = execute(extractStacks(workspace), { inputs: () => ({ light: 0, temp: 0, distance: sonar }), out, now: () => nowMs, changed: () => {} });
  let programEnded = false;
  let nextWakeMs = 0;
  let applied = { a: 0, b: 0 };
  let lastCommand = { a: 0, b: 0 };
  let lastEffectiveMs = 0;
  const pending: { at: number; a: number; b: number }[] = [];

  const frames: TelemetryFrame[] = [];
  let passedAtS: number | null = null;
  let stopAtMs = Infinity;
  let nextFrameMs = FRAME_MS;

  for (; nowMs < maxSimS * 1000 && nowMs < stopAtMs; nowMs += TICK_S * 1000) {
    while (pending.length > 0 && pending[0].at <= nowMs) {
      const cmd = pending.shift()!;
      applied = { a: cmd.a, b: cmd.b };
    }
    if (!programEnded && nowMs >= nextWakeMs) {
      const step = gen.next();
      if (step.done) {
        programEnded = true;
        applied = { a: 0, b: 0 }; // a finished program leaves the wheels off, like the stage does
        pending.length = 0;
      } else {
        nextWakeMs = nowMs + Math.max(0, step.value);
        const command = { a: out.motor["MOTOR-A"] ?? 0, b: out.motor["MOTOR-B"] ?? 0 };
        if (command.a !== lastCommand.a || command.b !== lastCommand.b) {
          lastCommand = command;
          lastEffectiveMs = Math.max(lastEffectiveMs, nowMs + latency());
          pending.push({ at: lastEffectiveMs, ...command });
        }
      }
    }
    stepWorld(world, { motorA: applied.a, motorB: applied.b, servoDeg: 90 }, TICK_S);
    sonar = sonarCm(world, world.servoDeg);

    if (nowMs + TICK_S * 1000 >= nextFrameMs) {
      const data = roverFrame(world, { motorA: applied.a, motorB: applied.b, servoDeg: 90 });
      data.program_done = programEnded ? 1 : 0;
      frames.push({ id: frames.length + 1, receivedAt: nextFrameMs, raw: JSON.stringify(data), data, source: "student" });
      nextFrameMs += FRAME_MS;
      if (passedAtS === null && evaluateWinCondition(win, frames).status === "passed") {
        passedAtS = nextFrameMs / 1000;
        if (!runToEnd) stopAtMs = nowMs + stopAfterPassS * 1000;
      }
    }
  }
  return { frames, passedAtS, collisions: world.stats.collisions, final: evaluateWinCondition(win, frames), programEnded, simS: nowMs / 1000 };
}

/** Longest stretch (ms) of consecutive frames whose reading is inside the parking window. */
function longestInWindowMs(frames: TelemetryFrame[]): number {
  let start: number | null = null;
  let best = 0;
  for (const f of frames) {
    const cm = f.data?.ultrasonic_cm;
    if (typeof cm === "number" && cm >= WINDOW_LO && cm <= WINDOW_HI) {
      start ??= f.receivedAt;
      best = Math.max(best, f.receivedAt - start);
    } else start = null;
  }
  return best;
}

const speedLevels = (frames: TelemetryFrame[]) => {
  const levels = new Set<number>();
  for (const f of frames) {
    const a = Math.abs(Number(f.data?.motor_a ?? 0));
    const b = Math.abs(Number(f.data?.motor_b ?? 0));
    if (a >= 1) levels.add(a);
    if (b >= 1) levels.add(b);
  }
  return levels;
};

const BOARDS: RoverBoard[] = ["esp32", "microbit"];
const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1);

describe("lesson 20 data", () => {
  it("is a rover-arena lesson with the approved setup", () => {
    expect(lesson.simulationType).toBe("rover-arena");
    expect(rover).toMatchObject({ arena: "straight-wall", showSonarBeam: true, sensorOnServo: false, showGoals: false, parkWindowCm: [6, 14] });
    expect(win.secondary).toMatchObject({ targetMetric: "distinct_motor_speeds_before_stop", operator: ">=", targetValue: 2, measurable: "sim-only" });
    expect(lesson.aiTutor.commonMistakes.map((m) => m.conditionCode)).toEqual(["COLLISION", "PARKED_TOO_FAR", "PARKED_TOO_CLOSE", "SINGLE_SPEED_APPROACH"]);
  });

  it("never shows the toy brand to students", () => {
    const shown = [lesson.titleVi, lesson.subtitleVi, ...lesson.steamConceptsVi, win.descriptionVi, lesson.aiTutor.initialGreetingVi,
      ...lesson.aiTutor.commonMistakes.map((m) => m.hintVi), ...lesson.hardwarePorts.map((p) => p.labelVi)];
    expect(shown.join(" ")).not.toMatch(/lego/i);
  });

  it("the sample program is registered and uses only the lesson's blocks", () => {
    const demo = ROVER_DEMOS["lesson-20"];
    expect(countBlocks(extractStacks(demo))).toBeGreaterThan(10);
    const used = new Set<string>();
    const visit = (node: { type: string; inputs?: Record<string, { block?: never; shadow?: never }>; next?: { block?: unknown } } | undefined): void => {
      if (!node) return;
      used.add(node.type);
      for (const input of Object.values(node.inputs ?? {})) {
        visit((input as { block?: typeof node }).block);
        visit((input as { shadow?: typeof node }).shadow);
      }
      visit(node.next?.block as typeof node);
    };
    extractStacks(demo).forEach((s) => visit(s as Parameters<typeof visit>[0]));
    const allowed = new Set([...lesson.defaultBlocklyBlocks, "math_number"]);
    expect([...used].filter((t) => !allowed.has(t))).toEqual([]);
  });
});

describe("lesson 20 sample program wins headless (noise on, 150-400 ms reaction delay)", () => {
  for (const board of BOARDS) {
    for (const seed of SEEDS) {
      it(`${board}, seed ${seed}`, () => {
        const run = runProgram(ROVER_DEMOS["lesson-20"], { board, seed, latencyMs: [150, 400], runToEnd: true, maxSimS: 60 });
        expect(run.passedAtS, "wins in under 60 s of sim time").not.toBeNull();
        expect(run.passedAtS!).toBeLessThan(60);
        expect(run.collisions).toBe(0);
        expect(longestInWindowMs(run.frames)).toBeGreaterThanOrEqual(1500);
        expect(speedLevels(run.frames).size).toBeGreaterThanOrEqual(2);
        expect(run.final.status).toBe("passed");
        expect(run.final.mistakeCode).toBeUndefined();
      });
    }
  }

  it("also wins with no latency at all (the real stage)", () => {
    for (const board of BOARDS) {
      const run = runProgram(ROVER_DEMOS["lesson-20"], { board, seed: 3, runToEnd: true });
      expect(run.final.status).toBe("passed");
      expect(run.collisions).toBe(0);
    }
  });

  it("still wins without any beep block (the beeps are not graded)", () => {
    for (const board of BOARDS) {
      for (const seed of [1, 2, 3]) {
        const run = runProgram(parkingProgram({ withBeep: false }), { board, seed, latencyMs: [150, 400], runToEnd: true });
        expect(run.final.status, `${board} ${seed}`).toBe("passed");
      }
    }
  });
});

describe("the first frames are never reported as a parking mistake", () => {
  it("a car that has not moved yet reads about 124 cm and gets no mistake code", () => {
    const run = runProgram(ROVER_DEMOS["lesson-20"], { board: "esp32", seed: 1, maxSimS: 0.5 });
    expect(run.frames.length).toBeGreaterThan(0);
    const first = run.frames[0].data!;
    expect(first.ultrasonic_cm as number).toBeGreaterThan(120);
    for (let n = 1; n <= run.frames.length; n++) {
      expect(evaluateWinCondition(win, run.frames.slice(0, n)).mistakeCode).toBeUndefined();
    }
  });

  it("a program that waits 4 s before moving is not parked either", () => {
    const wait = { blocks: { blocks: [{ type: "snaplab_wait_ms", fields: { MS: 4000 }, next: { block: { type: "snaplab_drive_motors", fields: { DIR: "FORWARD" } } } }] } } as SerializedWorkspace;
    const run = runProgram(wait, { board: "esp32", seed: 1, maxSimS: 3.5 });
    expect(run.frames.every((f) => f.data!.drive === "STOP")).toBe(true);
    expect(run.final.mistakeCode).toBeUndefined();
    expect(run.final.status).not.toBe("passed");
  });

  it("an empty program that has ended while the car stands far away is PARKED_TOO_FAR", () => {
    const run = runProgram({ blocks: { blocks: [] } }, { board: "esp32", seed: 1, maxSimS: 3 });
    expect(run.programEnded).toBe(true);
    expect(run.final.mistakeCode).toBe("PARKED_TOO_FAR");
  });
});

describe("wrong programs are recognised", () => {
  it("driving at 80% until the sonar reads 12 cm is caught (COLLISION or PARKED_TOO_CLOSE)", () => {
    // 80% is 34 cm/s: with at least 250 ms of reaction delay the car travels 8 cm or more after the stop decision,
    // so it can only end up closer than 6 cm or hit the wall.
    for (const board of BOARDS) {
      for (const seed of SEEDS) {
        const run = runProgram(singleSpeedParkingProgram(80, 300, 12), { board, seed, latencyMs: [250, 400], runToEnd: true, maxSimS: 20 });
        expect(run.final.status, `${board} ${seed}`).not.toBe("passed");
        expect(["COLLISION", "PARKED_TOO_CLOSE"], `${board} ${seed}`).toContain(run.final.mistakeCode);
      }
    }
  });

  it("with the full 150-400 ms delay an 80% single-speed run never passes, whichever way it ends", () => {
    for (const board of BOARDS) {
      for (const seed of SEEDS) {
        const run = runProgram(singleSpeedParkingProgram(80, 200, 12), { board, seed, latencyMs: [150, 400], runToEnd: true, maxSimS: 20 });
        expect(run.final.status, `${board} ${seed}`).not.toBe("passed");
        expect(["COLLISION", "PARKED_TOO_CLOSE", "SINGLE_SPEED_APPROACH"], `${board} ${seed}`).toContain(run.final.mistakeCode);
      }
    }
  });

  it("driving straight into the wall is COLLISION", () => {
    const blind = { blocks: { blocks: [{ type: "snaplab_drive_motors", fields: { DIR: "FORWARD" }, next: { block: { type: "snaplab_wait_ms", fields: { MS: 9000 } } } }] } } as SerializedWorkspace;
    for (const board of BOARDS) {
      const run = runProgram(blind, { board, seed: 1, runToEnd: true, maxSimS: 12 });
      expect(run.collisions).toBeGreaterThanOrEqual(1);
      expect(run.final.status).not.toBe("passed");
      expect(run.final.mistakeCode).toBe("COLLISION");
    }
  });

  it("a car that is still rolling does not pass just because the sonar crosses the window", () => {
    const rolling: TelemetryFrame[] = Array.from({ length: 30 }, (_, i) => {
      const data = { device: "sim", ultrasonic_cm: 10 - i * 0.01, drive: "FORWARD", motor_a: i < 5 ? 50 : 20, motor_b: i < 5 ? 50 : 20, collisions: 0 };
      return { id: i + 1, receivedAt: 100 * (i + 1), raw: JSON.stringify(data), data, source: "student" as const };
    });
    expect(evaluateWinCondition(win, rolling).status).not.toBe("passed");
  });

  it("stopping too early is PARKED_TOO_FAR", () => {
    const run = runProgram(parkingProgram({ stopCm: 40, midCm: 60, farCm: 100 }), { board: "esp32", seed: 2, runToEnd: true, maxSimS: 30 });
    expect(run.final.status).not.toBe("passed");
    expect(run.final.mistakeCode).toBe("PARKED_TOO_FAR");
  });

  it("one speed all the way, stopping inside the window, is SINGLE_SPEED_APPROACH", () => {
    // 25% is slow enough to stop inside the window with no reaction delay.
    const run = runProgram(singleSpeedParkingProgram(25, 100, 12), { board: "esp32", seed: 4, runToEnd: true, maxSimS: 40 });
    expect(longestInWindowMs(run.frames)).toBeGreaterThanOrEqual(1500);
    expect(run.collisions).toBe(0);
    expect(run.final.status).not.toBe("passed");
    expect(run.final.mistakeCode).toBe("SINGLE_SPEED_APPROACH");
  });

  it("the same single-speed run is not blamed for speed on a real car (secondary is sim-only)", () => {
    const run = runProgram(singleSpeedParkingProgram(25, 100, 12), { board: "esp32", seed: 4, runToEnd: true, maxSimS: 40 });
    const hardware: TelemetryFrame[] = run.frames.map((f) => {
      const { ultrasonic_cm, drive } = f.data as Record<string, unknown>;
      const data = { device: "esp32", ultrasonic_cm, drive };
      return { id: f.id, receivedAt: f.receivedAt, raw: JSON.stringify(data), data };
    });
    const result = evaluateWinCondition(win, hardware);
    expect(result.status).toBe("passed");
    expect(result.mistakeCode).toBeUndefined();
  });
});

describe("a missing else branch is harmless", () => {
  it("does not throw or hang, and the evaluator still answers", () => {
    for (const board of BOARDS) {
      const run = runProgram(parkingProgram({ withElse: false }), { board, seed: 5, latencyMs: [150, 400], runToEnd: true, maxSimS: 60 });
      expect(run.simS).toBeLessThanOrEqual(60.1);
      expect(run.frames.length).toBeGreaterThan(0);
      expect(["in_progress", "passed"]).toContain(run.final.status);
      expect(run.final.progress).toBeGreaterThanOrEqual(0);
      expect(run.final.progress).toBeLessThanOrEqual(1);
      expect(typeof run.final.messageVi).toBe("string");
    }
  });
});

describe("lesson 20 blocks turn into MicroPython", () => {
  it("the three-way if becomes if / elif / else on both boards", () => {
    registerSnapLabBlocks();
    const ws = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: ROVER_DEMOS["lesson-20"].blocks!.blocks } }, ws);
      for (const board of ["esp32", "microbit"] as const) {
        const { code } = generateMicroPython(ws, lesson.titleVi, board);
        expect(code).toContain("while not read_distance_cm() <= 13:");
        expect(code).toMatch(/if read_distance_cm\(\) > 60:/);
        expect(code).toMatch(/elif read_distance_cm\(\) > 30:/);
        expect(code).toMatch(/\n {8}else:\n/);
        expect(code).toContain('set_motor("MOTOR-A", 80)');
        expect(code).toContain("beep()");
      }
    } finally {
      ws.dispose();
    }
  });

  it("the flyout offers an if block that already has one else-if and an else", () => {
    registerSnapLabBlocks();
    const toolbox = buildToolbox(lesson.defaultBlocklyBlocks, [], "lesson-20") as unknown as { contents: Record<string, unknown>[] };
    const ifBlock = toolbox.contents.find((b) => b.type === "controls_if");
    expect(ifBlock?.extraState).toEqual({ elseIfCount: 1, hasElse: true });
    const other = buildToolbox(["controls_if"], [], "lesson-11") as unknown as { contents: Record<string, unknown>[] };
    expect(other.contents.find((b) => b.type === "controls_if")?.extraState).toBeUndefined();
  });
});
