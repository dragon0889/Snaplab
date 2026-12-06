import { describe, expect, it } from "vitest";
import { buildPrelude } from "@/lib/blockly/helpers";
import { SIGNAL_IMAGE, SIGNAL_PATTERN, type Signal } from "@/lib/microbit/led-patterns";

const SIGNALS: Signal[] = ["RED", "GREEN", "YELLOW", "OFF"];

describe("LED signal pictures", () => {
  it("every picture is 5x5 and the three real signals differ from each other and from off", () => {
    for (const s of SIGNALS) {
      expect(SIGNAL_PATTERN[s]).toHaveLength(5);
      for (const row of SIGNAL_PATTERN[s]) expect(row).toMatch(/^[01]{5}$/);
    }
    const shapes = SIGNALS.map((s) => SIGNAL_PATTERN[s].join(""));
    expect(new Set(shapes).size).toBe(SIGNALS.length);
  });

  it("the MicroPython helper shows the Image the preview documents", () => {
    const code = buildPrelude("v1", ["snaplab_set_rgb"]);
    for (const s of SIGNALS) {
      const image = SIGNAL_IMAGE[s];
      if (image) expect(code, s).toContain(`display.show(${image})`);
    }
    expect(code).toContain("display.clear()");
  });
});
