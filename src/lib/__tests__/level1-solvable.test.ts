import { describe, expect, it } from "vitest";
import { buildToolbox, flattenToolbox } from "@/lib/blockly/blocks";
import { blocks as B, createOutputs, execute, type BlockNode, type ExecContext, type Inputs } from "@/lib/blockly/interpreter";
import { SNAPLAB_CURRICULUM } from "@/lib/lessons-data/curriculum";

const { b } = B;
const num = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
const chain = (...nodes: BlockNode[]): BlockNode => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = { block: nodes[i + 1] };
  return nodes[0];
};

/** A student's working program for each level 1 lesson, built only from blocks the lesson is meant to offer. */
const SOLUTIONS: Record<string, BlockNode> = {
  "lesson-01": chain(
    b("snaplab_set_rgb", { COLOR: "RED" }),
    b("snaplab_wait_seconds", { SEC: 5 }),
    b("snaplab_set_rgb", { COLOR: "GREEN" }),
    b("controls_repeat_ext", {}, { TIMES: num(3), DO: { block: chain(b("snaplab_play_beep"), b("snaplab_wait_seconds", { SEC: 1 })) } }),
    b("snaplab_set_rgb", { COLOR: "YELLOW" }),
    b("snaplab_wait_seconds", { SEC: 2 }),
  ),
  "lesson-02": b("snaplab_forever", {}, {
    DO: {
      block: b("snaplab_play_tone_hz", {}, {
        FREQ: { block: b("snaplab_map_value", { IN_MIN: 0, IN_MAX: 1000, OUT_MIN: 262, OUT_MAX: 523 }, { VALUE: { block: b("snaplab_read_light") } }) },
      }),
    },
  }),
  "lesson-03": b("snaplab_forever", {}, {
    DO: {
      block: b("controls_if", {}, {
        IF0: { block: b("logic_compare", { OP: "GT" }, { A: { block: b("snaplab_read_temp") }, B: num(32) }) },
        DO0: { block: chain(b("snaplab_set_rgb", { COLOR: "RED" }), b("snaplab_play_beep")) },
        ELSE: { block: b("snaplab_set_rgb", { COLOR: "GREEN" }) },
      }),
    },
  }),
  "lesson-21": b("snaplab_forever", {}, {
    DO: {
      block: b("snaplab_on_shake", {}, {
        DO: { block: b("snaplab_show_number", {}, { VALUE: { block: b("snaplab_random_int", { MIN: 1, MAX: 6 }) } }) },
      }),
    },
  }),
  "lesson-22": b("snaplab_forever", {}, {
    DO: {
      block: b("controls_if", {}, {
        IF0: {
          block: b("logic_operation", { OP: "AND" }, {
            A: { block: b("logic_compare", { OP: "GTE" }, { A: { block: b("snaplab_read_tilt_x") }, B: num(-3) }) },
            B: { block: b("logic_compare", { OP: "LTE" }, { A: { block: b("snaplab_read_tilt_x") }, B: num(3) }) },
          }),
        },
        DO0: { block: b("snaplab_show_icon", { ICON: "CHECK" }) },
        ELSE: { block: b("snaplab_show_icon", { ICON: "CROSS" }) },
      }),
    },
  }),
  "lesson-23": chain(
    b("snaplab_calibrate_compass"),
    b("snaplab_forever", {}, {
      DO: {
        block: b("controls_if", {}, {
          IF0: {
            block: b("logic_operation", { OP: "OR" }, {
              A: { block: b("logic_compare", { OP: "LT" }, { A: { block: b("snaplab_read_compass_heading") }, B: num(45) }) },
              B: { block: b("logic_compare", { OP: "GT" }, { A: { block: b("snaplab_read_compass_heading") }, B: num(315) }) },
            }),
          },
          DO0: { block: b("snaplab_show_text", { TEXT: "N" }) },
        }),
      },
    }),
  ),
  "lesson-04": b("snaplab_forever", {}, {
    DO: { block: b("snaplab_display_dashboard_value", { LABEL: "cm" }, { VALUE: { block: b("snaplab_read_ultrasonic_cm") } }) },
  }),
};

function run(program: BlockNode, inputs: Inputs, steps = 40) {
  const out = createOutputs();
  const ctx: ExecContext = { inputs: () => inputs, out, now: () => 0, changed: () => undefined };
  const waits: number[] = [];
  const gen = execute([program], ctx);
  for (let i = 0; i < steps; i++) {
    const r = gen.next();
    if (r.done) break;
    waits.push(r.value);
  }
  return { out, waits };
}

const typesIn = (node: BlockNode | undefined, acc = new Set<string>()): Set<string> => {
  if (!node) return acc;
  acc.add(node.type);
  for (const slot of Object.values(node.inputs ?? {})) {
    typesIn(slot.block, acc);
    typesIn(slot.shadow, acc);
  }
  typesIn(node.next?.block, acc);
  return acc;
};

// The micro:bit course has its own solutions in course-solvable.test.ts.
const level1 = SNAPLAB_CURRICULUM.filter((l) => l.level === 1 && l.kit === "snaplab");

describe("level 1 lessons can be solved with the blocks they offer", () => {
  it("has a reference solution for every level 1 lesson", () => {
    for (const lesson of level1) expect(SOLUTIONS[lesson.id], lesson.id).toBeDefined();
  });

  it("offers every block the solution needs, in the toolbox", () => {
    for (const lesson of level1) {
      const offered = new Set(flattenToolbox(buildToolbox(lesson.defaultBlocklyBlocks, [], lesson.id)).map((x) => x.type));
      for (const type of typesIn(SOLUTIONS[lesson.id])) {
        // Number inputs come with the block that needs them.
        if (type === "math_number") continue;
        expect(offered.has(type), `${lesson.id} is missing ${type}`).toBe(true);
      }
    }
  });

  it("lesson 1: red 5 s, green with 3 beeps, then yellow 2 s", () => {
    const { out, waits } = run(SOLUTIONS["lesson-01"], { light: 0, temp: 0, distance: 0 });
    expect(out.beepCount).toBe(3);
    expect(out.rgb).toBe("YELLOW");
    expect(waits.filter((w) => w > 0).reduce((a, w) => a + w, 0)).toBe(5000 + 3 * 1000 + 2000);
  });

  it("lesson 2: brighter light plays a higher tone, inside 262-523 Hz", () => {
    const tones = [0, 250, 500, 750, 1000].map((light) => run(SOLUTIONS["lesson-02"], { light, temp: 0, distance: 0 }, 3).out.toneHz);
    expect(new Set(tones).size).toBeGreaterThanOrEqual(4);
    for (const t of tones) expect(t).toBeGreaterThanOrEqual(262);
    for (const t of tones) expect(t).toBeLessThanOrEqual(523);
  });

  it("lesson 3: red and a beep above 32 C, green otherwise", () => {
    const hot = run(SOLUTIONS["lesson-03"], { light: 0, temp: 36, distance: 0 }, 3).out;
    expect(hot.rgb).toBe("RED");
    expect(hot.beepCount).toBeGreaterThan(0);
    const cool = run(SOLUTIONS["lesson-03"], { light: 0, temp: 24, distance: 0 }, 3).out;
    expect(cool.rgb).toBe("GREEN");
    expect(cool.beepCount).toBe(0);
  });

  it("lesson 21: a shake shows a face from 1 to 6, no shake shows nothing", () => {
    const faces = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const { out } = run(SOLUTIONS["lesson-21"], { light: 0, temp: 0, distance: 0, shake: true }, 3);
      expect(out.display.kind).toBe("number");
      faces.add(Number(out.display.value));
    }
    for (const f of faces) expect(f >= 1 && f <= 6).toBe(true);
    expect(faces.size).toBeGreaterThanOrEqual(4);
    expect(run(SOLUTIONS["lesson-21"], { light: 0, temp: 0, distance: 0, shake: false }, 3).out.display.kind).toBe("none");
  });

  it("lesson 22: shows a tick when flat on either side and a cross when tilted", () => {
    const shown = (tiltX: number) => run(SOLUTIONS["lesson-22"], { light: 0, temp: 0, distance: 0, tiltX }, 3).out.display.value;
    expect(shown(0)).toBe("CHECK");
    expect(shown(-3)).toBe("CHECK");
    expect(shown(3)).toBe("CHECK");
    expect(shown(-10)).toBe("CROSS");
    expect(shown(10)).toBe("CROSS");
  });

  it("lesson 23: calibrates, then names north on both sides of 0 degrees", () => {
    const at = (heading: number) => run(SOLUTIONS["lesson-23"], { light: 0, temp: 0, distance: 0, heading }, 3).out;
    expect(at(10).compassCalibrated).toBe(true);
    expect(at(10).display.value).toBe("N");
    expect(at(355).display.value).toBe("N");
    expect(at(180).display.kind).toBe("none");
  });

  it("lesson 4: shows the measured distance", () => {
    expect(run(SOLUTIONS["lesson-04"], { light: 0, temp: 0, distance: 20 }, 3).out.dashboard.cm).toBe(20);
  });
});
