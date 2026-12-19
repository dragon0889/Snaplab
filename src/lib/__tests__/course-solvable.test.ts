import { describe, expect, it } from "vitest";
import { buildToolbox, flattenToolbox } from "@/lib/blockly/blocks";
import { blocks as B, createOutputs, execute, executeEvent, type BlockNode, type ExecContext, type Inputs } from "@/lib/blockly/interpreter";
import { AGGREGATES, type Row } from "@/lib/evaluator/metrics";
import { MICROBIT_COURSE } from "@/lib/lessons-data/microbit-course";
import { isWireFree } from "@/lib/lesson-steps";

const { b } = B;
const num = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
const chain = (...nodes: BlockNode[]): BlockNode => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = { block: nodes[i + 1] };
  return nodes[0];
};
const NONE: Inputs = { light: 0, temp: 0, distance: 0 };

/** A student's working program for each lesson of the micro:bit course, built only from blocks the lesson offers. */
export const SOLUTIONS: Record<string, BlockNode[]> = {
  "course-04": [b("snaplab_on_shake", {}, { DO: { block: chain(b("snaplab_memory_add", {}, { VALUE: num(1) }), b("snaplab_show_number", {}, { VALUE: { block: b("snaplab_memory_get") } })) } })],
  "course-06": [b("snaplab_on_shake", {}, {
    DO: {
      block: chain(
        b("snaplab_memory_set", {}, { VALUE: { block: b("snaplab_random_int", { MIN: 1, MAX: 3 }) } }),
        ...[["ROCK", 1], ["PAPER", 2], ["SCISSORS", 3]].map(([icon, n]) =>
          b("controls_if", {}, {
            IF0: { block: b("logic_compare", { OP: "EQ" }, { A: { block: b("snaplab_memory_get") }, B: num(n as number) }) },
            DO0: { block: b("snaplab_show_icon", { ICON: icon as string }) },
          })),
      ),
    },
  })],
  "course-05": [b("snaplab_forever", {}, {
    DO: {
      block: b("controls_if", {}, {
        IF0: { block: b("logic_compare", { OP: "LT" }, { A: { block: b("snaplab_read_light") }, B: num(300) }) },
        DO0: { block: b("snaplab_show_icon", { ICON: "LAMP" }) },
        ELSE: { block: b("snaplab_show_icon", { ICON: "BLANK" }) },
      }),
    },
  })],
  "course-12": [b("snaplab_on_button_pressed", { BTN: "A" }, { DO: { block: b("snaplab_show_number", {}, { VALUE: { block: b("snaplab_random_int", { MIN: 1, MAX: 4 }) } }) } })],
  "course-14": [b("snaplab_forever", {}, {
    DO: {
      block: chain(
        b("controls_if", {}, {
          IF0: { block: b("logic_compare", { OP: "LT" }, { A: { block: b("snaplab_read_tilt_x") }, B: num(-20) }) },
          DO0: { block: b("snaplab_play_tone_hz", {}, { FREQ: num(262) }) },
        }),
        b("controls_if", {}, {
          IF0: { block: b("logic_compare", { OP: "GT" }, { A: { block: b("snaplab_read_tilt_x") }, B: num(20) }) },
          DO0: { block: b("snaplab_play_tone_hz", {}, { FREQ: num(392) }) },
        }),
        b("controls_if", {}, {
          IF0: {
            block: b("logic_operation", { OP: "AND" }, {
              A: { block: b("logic_compare", { OP: "GTE" }, { A: { block: b("snaplab_read_tilt_x") }, B: num(-20) }) },
              B: { block: b("logic_compare", { OP: "LTE" }, { A: { block: b("snaplab_read_tilt_x") }, B: num(20) }) },
            }),
          },
          DO0: { block: b("snaplab_play_tone_hz", {}, { FREQ: num(330) }) },
        }),
      ),
    },
  })],
  "course-10": ["A", "B"].map((btn, i) =>
    b("snaplab_on_button_pressed", { BTN: btn }, {
      DO: { block: chain(b("snaplab_show_icon", { ICON: i === 0 ? "SUN" : "MOON" }), b("snaplab_wait_seconds", { SEC: 2 }), b("snaplab_show_text", { TEXT: i === 0 ? "S" : "M" })) },
    })),
  "course-11": [b("snaplab_forever", {}, {
    DO: { block: chain(...[1, 2, 3, 4].flatMap((n) => [b("snaplab_show_icon", { ICON: `VOLCANO_${n}` }), b("snaplab_wait_ms", { MS: 300 })])) },
  })],
  "course-16": [b("snaplab_forever", {}, {
    DO: {
      block: chain(
        b("controls_if", {}, {
          IF0: { block: b("logic_compare", { OP: "GT" }, { A: { block: b("snaplab_read_temp") }, B: { block: b("snaplab_memory_get") } }) },
          DO0: { block: b("snaplab_memory_set", {}, { VALUE: { block: b("snaplab_read_temp") } }) },
        }),
        b("snaplab_show_number", {}, { VALUE: { block: b("snaplab_memory_get") } }),
        b("snaplab_wait_seconds", { SEC: 1 }),
      ),
    },
  })],
  "course-28": [b("snaplab_on_button_pressed", { BTN: "A" }, {
    DO: { block: b("controls_repeat_ext", {}, { TIMES: num(4), DO: { block: chain(b("snaplab_show_number", {}, { VALUE: { block: b("snaplab_random_int", { MIN: 0, MAX: 9 }) } }), b("snaplab_wait_seconds", { SEC: 1 })) } }) },
  })],
  "course-29": [chain(...["H", "E", "L", "L", "O"].flatMap((l) => [b("snaplab_show_shifted_letter", { LETTER: l }, { SHIFT: num(3) }), b("snaplab_wait_seconds", { SEC: 1 })]))],
};

function runMain(stacks: BlockNode[], inputs: Inputs, steps = 60) {
  const out = createOutputs();
  const ctx: ExecContext = { inputs: () => inputs, out, now: () => 0, changed: () => undefined };
  const shown: string[] = [];
  const gen = execute(stacks, ctx);
  for (let i = 0; i < steps; i++) {
    const r = gen.next();
    if (r.done) break;
    shown.push(`${out.display.kind}:${out.display.value}`);
  }
  return { out, shown };
}

function press(stacks: BlockNode[], button: string, steps = 80) {
  const out = createOutputs();
  const ctx: ExecContext = { inputs: () => NONE, out, now: () => 0, changed: () => undefined };
  const shown: string[] = [];
  const gen = executeEvent(stacks, "button", button, ctx);
  for (let i = 0; i < steps; i++) {
    const r = gen.next();
    if (r.done) break;
    shown.push(`${out.display.kind}:${out.display.value}`);
  }
  return { out, shown };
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

const rows = (...items: Record<string, unknown>[]): Row[] => items.map((d, i) => ({ t: i * 100, d }));

describe("the micro:bit course", () => {
  it("has 34 lessons, numbered 1 to 34 within their own tab, over five levels, that need no wiring", () => {
    expect(MICROBIT_COURSE.map((l) => l.lessonNumber)).toEqual(Array.from({ length: 34 }, (_, i) => i + 1));
    expect([...new Set(MICROBIT_COURSE.map((l) => l.level))]).toEqual([1, 2, 3, 4, 5]);
    for (const l of MICROBIT_COURSE) {
      expect(l.kit).toBe("microbit-course");
      expect(isWireFree(l), l.id).toBe(true);
      expect(l.hardwarePorts.every((p) => p.cableType === "Built-in")).toBe(true);
    }
  });

  it("offers every block the reference solution needs", () => {
    for (const lesson of MICROBIT_COURSE) {
      const offered = new Set(flattenToolbox(buildToolbox(lesson.defaultBlocklyBlocks, [], lesson.id)).map((x) => x.type));
      const solution = SOLUTIONS[lesson.id];
      if (!solution) continue; // lessons 1-3, 7-9, ... are graded by their own simulation
      for (const stack of solution) {
        for (const type of typesIn(stack)) {
          if (type === "math_number") continue;
          expect(offered.has(type), `${lesson.id} is missing ${type}`).toBe(true);
        }
      }
    }
  });

  it("course lesson 4: every shake adds one and shows the total", () => {
    const out = createOutputs();
    let shake = true;
    const ctx: ExecContext = { inputs: () => ({ ...NONE, shake }), out, now: () => 0, changed: () => undefined };
    const gen = execute(SOLUTIONS["course-04"], ctx);
    for (let i = 1; i <= 10; i++) {
      shake = true;
      gen.next();
      expect(out.display.value, `after shake ${i}`).toBe(i);
      shake = false;
      gen.next();
      expect(out.display.value).toBe(i);
    }
  });

  it("course lesson 6: a shake can show rock, paper and scissors, and nothing else", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 80; i++) {
      const { out } = runMain(SOLUTIONS["course-06"], { ...NONE, shake: true }, 3);
      expect(out.display.kind).toBe("icon");
      seen.add(String(out.display.value));
    }
    expect([...seen].sort()).toEqual(["PAPER", "ROCK", "SCISSORS"]);
  });

  it("course lesson 5: lamp on in the dark, off in the light", () => {
    const at = (light: number) => runMain(SOLUTIONS["course-05"], { ...NONE, light }, 3).out.display.value;
    expect(at(30)).toBe("LAMP");
    expect(at(900)).toBe("BLANK");
  });

  it("course lesson 12: a press of A draws a number from 1 to 4", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 80; i++) seen.add(Number(press(SOLUTIONS["course-12"], "A").out.display.value));
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
    expect(press(SOLUTIONS["course-12"], "B").out.display.kind).toBe("none");
  });

  it("course lesson 14: three tilts give three different notes in range", () => {
    const tone = (tiltX: number) => runMain(SOLUTIONS["course-14"], { ...NONE, tiltX }, 3).out.toneHz;
    expect(new Set([tone(-45), tone(0), tone(45)]).size).toBe(3);
    for (const t of [tone(-45), tone(0), tone(45)]) {
      expect(t).toBeGreaterThanOrEqual(262);
      expect(t).toBeLessThanOrEqual(523);
    }
  });

  it("course lesson 10: each button shows a picture, waits, then shows a letter", () => {
    const a = press(SOLUTIONS["course-10"], "A");
    expect(a.shown[0]).toBe("icon:SUN");
    expect(a.out.display).toEqual({ kind: "text", value: "S" });
    expect(press(SOLUTIONS["course-10"], "B").out.display).toEqual({ kind: "text", value: "M" });
  });

  it("course lesson 11: the four volcano frames come in order", () => {
    const frames = runMain(SOLUTIONS["course-11"], NONE, 12).shown.filter((s, i, all) => s !== all[i - 1]).filter((s) => s.startsWith("icon:"));
    expect(frames.slice(0, 4)).toEqual(["icon:VOLCANO_1", "icon:VOLCANO_2", "icon:VOLCANO_3", "icon:VOLCANO_4"]);
  });

  it("course lesson 16: the display keeps the highest temperature after moving somewhere cooler", () => {
    const out = createOutputs();
    let temp = 27;
    const ctx: ExecContext = { inputs: () => ({ ...NONE, temp }), out, now: () => 0, changed: () => undefined };
    const gen = execute(SOLUTIONS["course-16"], ctx);
    for (const t of [27, 36, 31]) {
      temp = t;
      gen.next();
      gen.next();
    }
    expect(out.display.value).toBe(36);
  });

  it("course lesson 28: a press reads out four digits from 0 to 9", () => {
    const out = createOutputs();
    const log: number[] = [];
    const ctx: ExecContext = { inputs: () => NONE, out, now: () => 0, changed: () => log.push(Number(out.display.value)) };
    const gen = executeEvent(SOLUTIONS["course-28"], "button", "A", ctx);
    for (let i = 0; i < 40 && !gen.next().done; i++);
    expect(log).toHaveLength(4);
    for (const d of log) expect(d >= 0 && d <= 9 && Number.isInteger(d)).toBe(true);
  });

  it("course lesson 29: HELLO with key 3 becomes KHOOR", () => {
    const out = createOutputs();
    const letters: string[] = [];
    const ctx: ExecContext = { inputs: () => NONE, out, now: () => 0, changed: () => letters.push(String(out.display.value)) };
    const gen = execute(SOLUTIONS["course-29"], ctx);
    for (let i = 0; i < 30 && !gen.next().done; i++);
    expect(letters.join("")).toBe("KHOOR");
  });
});

describe("the course metrics", () => {
  it("every telemetry win condition of the course names a metric the grader can compute", () => {
    for (const l of MICROBIT_COURSE) {
      if (l.winCondition.type !== "hardware_telemetry") continue;
      expect(Object.keys(AGGREGATES), l.id).toContain(l.winCondition.targetMetric);
    }
  });

  it("distinct_rps_icons counts the three shapes only", () => {
    expect(AGGREGATES.distinct_rps_icons(rows({ rps: "ROCK" }, { rps: "ROCK" }, { rps: "PAPER" }, { rps: "" }))).toBe(2);
    expect(AGGREGATES.distinct_rps_icons(rows({ rps: "ROCK" }, { rps: "PAPER" }, { rps: "SCISSORS" }))).toBe(3);
  });

  it("activity_picker_values needs 1-4 and voids the run for anything else", () => {
    expect(AGGREGATES.activity_picker_values(rows({ activity: -1 }, { activity: 1 }, { activity: 2 }, { activity: 3 }, { activity: 4 }))).toBe(4);
    expect(AGGREGATES.activity_picker_values(rows({ activity: 1 }, { activity: 5 }))).toBe(0);
  });

  it("flashcard_pairs wants a picture, a pause of a second, then a letter", () => {
    const fast: Row[] = [{ t: 0, d: { card_kind: "icon", card_value: "SUN" } }, { t: 300, d: { card_kind: "text", card_value: "S" } }];
    expect(AGGREGATES.flashcard_pairs(fast)).toBe(0);
    const ok: Row[] = [
      { t: 0, d: { card_kind: "icon", card_value: "SUN" } }, { t: 100, d: { card_kind: "icon", card_value: "SUN" } }, { t: 2100, d: { card_kind: "text", card_value: "S" } },
      { t: 3000, d: { card_kind: "icon", card_value: "MOON" } }, { t: 5200, d: { card_kind: "text", card_value: "M" } },
    ];
    expect(AGGREGATES.flashcard_pairs(ok)).toBe(2);
  });

  it("volcano_eruptions counts full 1-2-3-4 runs", () => {
    const f = (...frames: number[]) => rows(...frames.map((n) => ({ frame: n ? `VOLCANO_${n}` : "" })));
    expect(AGGREGATES.volcano_eruptions(f(1, 2, 3, 4, 1, 2, 3, 4))).toBe(2);
    expect(AGGREGATES.volcano_eruptions(f(4, 3, 2, 1))).toBe(0);
    expect(AGGREGATES.volcano_eruptions(f(1, 3, 4, 1, 2, 3, 4))).toBe(1);
  });

  it("max_temp_held wants the high value still shown after leaving the hot place", () => {
    const ok = rows({ temp_c: 27, shown: 27 }, { temp_c: 36, shown: 36 }, { temp_c: 31, shown: 36 });
    expect(AGGREGATES.max_temp_held(ok)).toBe(1);
    const follows = rows({ temp_c: 27, shown: 27 }, { temp_c: 36, shown: 36 }, { temp_c: 31, shown: 31 });
    expect(AGGREGATES.max_temp_held(follows)).toBe(0);
  });

  it("password_generator_ok wants a 4-digit code and at least two different codes", () => {
    expect(AGGREGATES.password_generator_ok(rows({ pin_len: 4, pin_bad: 0, pins_distinct: 2 }))).toBe(1);
    expect(AGGREGATES.password_generator_ok(rows({ pin_len: 3, pin_bad: 0, pins_distinct: 2 }))).toBe(0);
    expect(AGGREGATES.password_generator_ok(rows({ pin_len: 4, pin_bad: 1, pins_distinct: 2 }))).toBe(0);
    expect(AGGREGATES.password_generator_ok(rows({ pin_len: 4, pin_bad: 0, pins_distinct: 1 }))).toBe(0);
  });
});
