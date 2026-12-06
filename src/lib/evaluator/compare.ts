import type { WinCondition } from "@/lib/lessons-data/curriculum";

/** Compares a measured value with a win condition target (`between` takes a [min, max] pair). */
export function compare(
  op: WinCondition["operator"] | NonNullable<WinCondition["secondary"]>["operator"],
  value: number,
  target: WinCondition["targetValue"],
): boolean {
  if (op === "between" && Array.isArray(target) && typeof target[0] === "number") {
    return value >= target[0] && value <= (target[1] as number);
  }
  if (typeof target !== "number") return false;
  switch (op) {
    case ">": return value > target;
    case ">=": return value >= target;
    case "<": return value < target;
    case "==": return value === target;
    default: return false;
  }
}
