import type { EvalResult } from "./types";

/** How far a result has got; -1 when its data cannot grade the lesson at all. */
function score(r: EvalResult): number {
  if (r.status === "passed") return 2;
  return r.status === "waiting" || !r.measurable ? -1 : r.progress;
}

/**
 * The simulation and a connected board are graded apart, and the one that got further counts. A board whose
 * program sends nothing back (cars, gestures, voice) must not hide what the student did in the simulation.
 */
export function pickResult(sim: EvalResult, board: EvalResult): EvalResult {
  const boardScore = score(board);
  return boardScore >= 0 && boardScore >= score(sim) ? board : sim;
}
