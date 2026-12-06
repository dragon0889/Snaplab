import type { WinCondition } from "@/lib/lessons-data/curriculum";
import { AGGREGATES, hasField, motorLevelsBeforeStop, num, str, type Row } from "./metrics";
import { compare } from "./compare";
import type { EvalResult } from "./types";

/**
 * "Drive up and stop inside a distance window" lessons (lesson 20, parking sensor): the main condition is a
 * `sensor_threshold` on `ultrasonic_cm` with `between` + `holdDurationMs`, graded together with the `drive` field so a car
 * that merely drives through the window does not pass. Extra, simulator-only checks come from `winCondition.secondary`.
 *
 * Mistake codes reported in `EvalResult.mistakeCode` (they match `aiTutor.commonMistakes[].conditionCode`):
 *   COLLISION, PARKED_TOO_FAR, PARKED_TOO_CLOSE, SINGLE_SPEED_APPROACH.
 */

export function isStopInWindowCondition(win: WinCondition, rows: Row[]): boolean {
  return (
    win.type === "sensor_threshold" &&
    win.operator === "between" &&
    win.targetMetric === "ultrasonic_cm" &&
    Array.isArray(win.targetValue) &&
    typeof win.targetValue[0] === "number" &&
    (win.holdDurationMs ?? 0) > 0 &&
    hasField(rows, "ultrasonic_cm") &&
    hasField(rows, "drive")
  );
}

/** True when the frames come from the simulator, which reports the motor power and collisions a real car cannot. */
const isSimRun = (rows: Row[]) => rows.some((r) => str(r, "device") === "sim" && ("motor_a" in r.d || "motor_b" in r.d));

/**
 * Mean ultrasonic reading (averaging hides the sensor noise) of the LATEST stationary period (drive = STOP) that lasted
 * at least `needMs`, or null. The very first frames do not count: a car that has not moved yet is not "parked" unless
 * it has driven forward before or the program has already ended.
 */
function latestParkedMeanCm(rows: Row[], needMs: number): number | null {
  let latest: number | null = null;
  let seenForward = false;
  let runStart = -1;
  let drivenBeforeRun = false;
  let sum = 0;
  let count = 0;
  rows.forEach((r, i) => {
    const drive = str(r, "drive");
    if (drive !== "STOP") {
      if (drive === "FORWARD") seenForward = true;
      runStart = -1;
      return;
    }
    const cm = num(r, "ultrasonic_cm");
    if (cm === null) return;
    if (runStart < 0) {
      runStart = i;
      drivenBeforeRun = seenForward;
      sum = 0;
      count = 0;
    }
    sum += cm;
    count += 1;
    const programEnded = num(r, "program_done") === 1;
    if ((drivenBeforeRun || programEnded) && r.t - rows[runStart].t >= needMs) {
      latest = sum / count; // keeps following the run until it ends
    }
  });
  return latest;
}

/** Stationary and inside the window, continuously for `needMs`. */
function heldInWindow(rows: Row[], lo: number, hi: number, needMs: number): number | null {
  let start: number | null = null;
  for (const r of rows) {
    const cm = num(r, "ultrasonic_cm");
    if (cm !== null && str(r, "drive") === "STOP" && cm >= lo && cm <= hi) {
      start ??= r.t;
      if (r.t - start >= needMs) return cm;
    } else start = null;
  }
  return null;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function evaluateStopInWindow(win: WinCondition, rows: Row[]): EvalResult {
  const [lo, hi] = win.targetValue as [number, number];
  const need = win.holdDurationMs ?? 0;
  const lastCm = [...rows].reverse().map((r) => num(r, "ultrasonic_cm")).find((v) => v !== null) ?? null;

  const collided = rows.some((r) => str(r, "event") === "COLLISION" || (num(r, "collisions") ?? 0) > 0);
  const heldCm = heldInWindow(rows, lo, hi, need);
  const held = heldCm !== null;

  const secondary = win.secondary;
  const aggregate = secondary ? AGGREGATES[secondary.targetMetric] : undefined;
  const secondaryMeasurable = Boolean(secondary && aggregate && (secondary.measurable === "both" ? true : isSimRun(rows)));
  const secondaryValue = secondaryMeasurable && aggregate ? aggregate(rows) : 0;
  const secondaryOk = !secondary || !secondaryMeasurable || compare(secondary.operator, secondaryValue, secondary.targetValue);

  if (held && !collided && secondaryOk) {
    return base({ status: "passed", progress: 1, value: heldCm, messageVi: "Xe đã đỗ đúng vạch, giỏi quá!" });
  }

  let mistakeCode: string | undefined;
  if (collided) {
    mistakeCode = "COLLISION";
  } else {
    const parkedCm = latestParkedMeanCm(rows, need);
    if (parkedCm !== null && parkedCm > hi) mistakeCode = "PARKED_TOO_FAR";
    else if (parkedCm !== null && parkedCm < lo) mistakeCode = "PARKED_TOO_CLOSE";
    else if (held && secondaryMeasurable && !secondaryOk && motorLevelsBeforeStop(rows).stopped) {
      mistakeCode = "SINGLE_SPEED_APPROACH";
    }
  }

  const needTarget = typeof secondary?.targetValue === "number" ? secondary.targetValue : 1;
  const progress = collided
    ? 0
    : Math.min(0.9, (held ? 0.5 : 0) + (secondaryMeasurable ? 0.4 * clamp01(secondaryValue / needTarget) : held ? 0.4 : 0));
  const inWindowNow = lastCm !== null && lastCm >= lo && lastCm <= hi;
  const messageVi = collided
    ? "Xe đã chạm tường. Con bấm chạy lại để thử cách khác nhé!"
    : held
      ? "Xe đã dừng đúng chỗ, nhưng còn một yêu cầu nữa của bài chưa đạt."
      : inWindowNow && str(rows[rows.length - 1], "drive") === "STOP"
        ? "Giữ nguyên thêm chút nữa nhé!"
        : "Xe chưa dừng đúng vạch, con thử lại nhé.";

  return base({ status: "in_progress", progress, value: lastCm, messageVi, mistakeCode });
}

const base = (r: Partial<EvalResult> & Pick<EvalResult, "status" | "messageVi">): EvalResult => ({
  progress: 0, steps: [], value: null, measurable: true, ...r,
});
