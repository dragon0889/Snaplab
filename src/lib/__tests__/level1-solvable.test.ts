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

const level1 = SNAPLAB_CURRICULUM.filter((l) => l.level === 1);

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

  it("lesson 4: shows the measured distance", () => {
    expect(run(SOLUTIONS["lesson-04"], { light: 0, temp: 0, distance: 20 }, 3).out.dashboard.cm).toBe(20);
  });
});
