import { describe, expect, it } from "vitest";
import { SNAPLAB_CURRICULUM } from "@/lib/lessons-data/curriculum";
import { buildPrelude, UNSUPPORTED } from "@/lib/blockly/helpers";

// Pins and PCA9685 channels follow Yahboom's SuperBitLibV2 driver and wiring diagrams.
describe("Super:bit drivers in the generated program", () => {
  it("reads the ultrasonic sensor on P1/P2 with an API micro:bit MicroPython has", () => {
    const code = buildPrelude("v1", ["snaplab_read_ultrasonic_cm"]);
    expect(code).toContain("_trig = pin1");
    expect(code).toContain("_echo = pin2");
    expect(code).toContain("machine.time_pulse_us(_echo, 1, 30000)");
    expect(code).not.toContain("pulse_in(");
  });

  it("drives servos through the PCA9685, set up once before it is used", () => {
    const code = buildPrelude("v1", ["snaplab_set_servo_angle", "snaplab_drive_motors"]);
    expect(code.match(/def _pwm\(/g)).toHaveLength(1);
    expect(code.indexOf("def _pwm(")).toBeLessThan(code.indexOf("def set_servo("));
    expect(code.indexOf("def _pwm(")).toBeLessThan(code.indexOf('set_motor("MOTOR-A", 0)'));
    expect(code).toContain('_SERVOS = {"SERVO-1": 0, "SERVO-2": 1}');
    expect(code).not.toMatch(/pin15|pin16/);
  });

  it("drives the left wheel on M1 and the right wheel on M3, on both boards", () => {
    const code = buildPrelude("v2", ["snaplab_set_dc_motor_speed"]);
    expect(code).toContain('_MOTORS = {"MOTOR-A": (9, 8), "MOTOR-B": (12, 13)}');
    expect(code).not.toContain("NotImplementedError");
    for (const board of ["v1", "v2"] as const) {
      expect(UNSUPPORTED[board].has("snaplab_drive_motors")).toBe(false);
      expect(UNSUPPORTED[board].has("snaplab_set_dc_motor_speed")).toBe(false);
    }
  });

  it("tells students the same pins the program uses", () => {
    const expected: Record<string, string> = {
      "PH2.0-1": "P1 (Trig), P2 (Echo)",
      "SERVO-1": "S1",
      "SERVO-2": "S2",
      "MOTOR-A": "M1",
      "MOTOR-B": "M3",
    };
    for (const lesson of SNAPLAB_CURRICULUM) {
      for (const port of lesson.hardwarePorts) {
        if (port.port in expected) expect(port.pinInfo.microbit, `${lesson.id} ${port.port}`).toBe(expected[port.port]);
      }
    }
  });
});
