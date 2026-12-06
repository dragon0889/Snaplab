import { blocks as B, demoProgram, type BlockNode, type SerializedWorkspace } from "@/lib/blockly/interpreter";

/**
 * Sample ("demo") programs of the Rover Arena lessons, keyed by lesson id. They are shown to the student but never
 * graded, and tests run them headless to prove each one wins its arena.
 */

const num = (n: number) => ({ shadow: B.b("math_number", { NUM: n }) });
const link = (...nodes: BlockNode[]): BlockNode => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = { block: nodes[i + 1] };
  return nodes[0];
};
const motor = (port: "MOTOR-A" | "MOTOR-B", pct: number) => B.b("snaplab_set_dc_motor_speed", { PORT: port }, { SPEED: num(pct) });
const bothMotors = (pct: number) => [motor("MOTOR-A", pct), motor("MOTOR-B", pct)];
const wait = (ms: number) => B.b("snaplab_wait_ms", { MS: ms });
const distanceIs = (op: "LT" | "LTE" | "GT" | "GTE", cm: number) =>
  B.b("logic_compare", { OP: op }, { A: { block: B.b("snaplab_read_ultrasonic_cm") }, B: num(cm) });

/** One distance band of the parking program: set both wheels, optionally beep, then wait. */
export function parkingBand(speedPct: number, waitMs: number, withBeep = true): BlockNode {
  return link(...bothMotors(speedPct), ...(withBeep ? [B.b("snaplab_play_beep")] : []), wait(waitMs));
}

/**
 * Lesson 20 shape: repeat until the sonar reads <= `stopCm`; far -> fast, middle -> medium, near -> slow;
 * then stop and light the LED green. `withElse: false` builds the "if / else if" without the final "else".
 */
export function parkingProgram(
  options: { stopCm?: number; farCm?: number; midCm?: number; speeds?: [number, number, number]; waits?: [number, number, number]; withBeep?: boolean; withElse?: boolean } = {},
): SerializedWorkspace {
  // Tuned with the headless lesson-20 tests: the slowest band is 25 % and the loop ends at 13 cm so that, even with a
  // 150-400 ms reaction delay, the car stops inside the 6-14 cm window (spec draft was 30 % and 12 cm: too close at times).
  const { stopCm = 13, farCm = 60, midCm = 30, speeds = [80, 50, 25], waits = [400, 250, 150], withBeep = true, withElse = true } = options;
  const inputs: NonNullable<BlockNode["inputs"]> = {
    IF0: { block: distanceIs("GT", farCm) },
    DO0: { block: parkingBand(speeds[0], waits[0], withBeep) },
    IF1: { block: distanceIs("GT", midCm) },
    DO1: { block: parkingBand(speeds[1], waits[1], withBeep) },
  };
  if (withElse) inputs.ELSE = { block: parkingBand(speeds[2], waits[2], withBeep) };
  const branch = B.b("controls_if", {}, inputs);
  branch.extraState = { elseIfCount: 1, hasElse: withElse };
  const loop = B.b("controls_whileUntil", { MODE: "UNTIL" }, { BOOL: { block: distanceIs("LTE", stopCm) }, DO: { block: branch } });
  return demoProgram(loop, B.b("snaplab_drive_motors", { DIR: "STOP" }), B.b("snaplab_set_rgb", { COLOR: "GREEN" }));
}

/** A fixed-speed program for tests and for wrong-on-purpose runs: no bands at all. */
export function singleSpeedParkingProgram(speedPct: number, waitMs: number, stopCm = 13): SerializedWorkspace {
  const loop = B.b("controls_whileUntil", { MODE: "UNTIL" }, { BOOL: { block: distanceIs("LTE", stopCm) }, DO: { block: parkingBand(speedPct, waitMs, false) } });
  return demoProgram(loop, B.b("snaplab_drive_motors", { DIR: "STOP" }));
}

export const ROVER_DEMOS: Readonly<Record<string, SerializedWorkspace>> = {
  "lesson-20": parkingProgram(),
};
