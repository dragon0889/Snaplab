import { describe, expect, it } from "vitest";
import type { WinCondition } from "@/lib/lessons-data/curriculum";
import { evaluateWinCondition } from "../evaluate";
import { pickResult } from "../pick";
import type { TelemetryFrame } from "../types";

const win: WinCondition = {
  type: "sensor_threshold",
  descriptionVi: "test",
  targetMetric: "ultrasonic_cm",
  operator: "<",
  targetValue: 10,
};

const frames = (...data: (Record<string, unknown> | null)[]): TelemetryFrame[] =>
  data.map((d, i) => ({ id: i, receivedAt: i * 100, raw: JSON.stringify(d), data: d }));

const grade = (sim: TelemetryFrame[], board: TelemetryFrame[]) =>
  pickResult(evaluateWinCondition(win, sim), evaluateWinCondition(win, board));

describe("grading with a micro:bit connected", () => {
  const passingSim = frames({ ultrasonic_cm: 5 });

  it("counts the simulation when the board sends nothing", () => {
    expect(grade(passingSim, []).status).toBe("passed");
  });

  it("counts the simulation when the board only prints plain text or unrelated data", () => {
    expect(grade(passingSim, frames(null)).status).toBe("passed");
    expect(grade(passingSim, frames({ device: "microbit", light: 3 })).status).toBe("passed");
  });

  it("counts the simulation when it got further than the board", () => {
    expect(grade(passingSim, frames({ ultrasonic_cm: 80 })).status).toBe("passed");
  });

  it("counts real board data when the simulation was not used", () => {
    expect(grade([], frames({ ultrasonic_cm: 5 })).status).toBe("passed");
    expect(grade([], frames({ ultrasonic_cm: 80 })).value).toBe(80);
  });

  it("still waits when neither has data", () => {
    expect(grade([], []).status).toBe("waiting");
  });
});
