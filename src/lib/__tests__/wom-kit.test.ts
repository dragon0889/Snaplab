import * as Blockly from "blockly";
import { describe, expect, it } from "vitest";
import { buildToolbox, flattenToolbox, registerSnapLabBlocks } from "@/lib/blockly/blocks";
import { blocks as B, createOutputs, execute, type BlockNode, type ExecContext, type Inputs } from "@/lib/blockly/interpreter";
import { generateMicroPython } from "@/lib/blockly/python";
import { getLessonById, WOM_PORT_REFERENCE } from "@/lib/lessons-data/curriculum";

const { b } = B;
const IDS = ["lesson-25", "lesson-26", "lesson-27", "lesson-28"] as const;
const num = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
const val = (node: BlockNode) => ({ block: node });
const chain = (...nodes: BlockNode[]): BlockNode => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = { block: nodes[i + 1] };
  return nodes[0];
};
const when = (cond: BlockNode, then: BlockNode, otherwise?: BlockNode): BlockNode => ({
  ...b("controls_if", {}, { IF0: val(cond), DO0: val(then), ...(otherwise ? { ELSE: val(otherwise) } : {}) }),
  ...(otherwise ? { extraState: { hasElse: true } } : {}),
});
const forever = (body: BlockNode) => b("snaplab_forever", {}, { DO: val(body) });
const servo = (pin: string, angle: number) => b("snaplab_servo360", { PIN: pin }, { ANGLE: num(angle) });
const wait = (sec: number) => b("snaplab_wait_seconds", { SEC: sec });

/** A working program for each lesson, built only from blocks the lesson offers. */
const SOLUTIONS: Record<(typeof IDS)[number], BlockNode> = {
  "lesson-25": forever(
    when(
      b("snaplab_pir_detected"),
      chain(servo("P1", 270), servo("P2", 80), b("snaplab_module_rgb", { COLOR: "WHITE" }), wait(2)),
      chain(servo("P1", 180), servo("P2", 180), b("snaplab_module_rgb", { COLOR: "OFF" })),
    ),
  ),
  "lesson-26": forever(
    when(
      b("snaplab_ir_blocked"),
      chain(
        b("snaplab_memory_add", {}, { VALUE: num(1) }),
        b("snaplab_tube_show", {}, { VALUE: val(b("snaplab_memory_get")) }),
        b("controls_whileUntil", { MODE: "WHILE" }, { BOOL: val(b("snaplab_ir_blocked")), DO: val(b("snaplab_wait_ms", { MS: 20 })) }),
      ),
    ),
  ),
  "lesson-27": forever(
    chain(
      when(b("snaplab_rocker_is", { DIR: "LEFT" }), servo("P1", 130)),
      when(b("snaplab_rocker_is", { DIR: "RIGHT" }), servo("P1", 230)),
      when(
        b("snaplab_module_button"),
        b("controls_repeat_ext", {}, { TIMES: num(2), DO: val(chain(servo("P1", 130), wait(0.3), servo("P1", 230), wait(0.3))) }),
      ),
    ),
  ),
  "lesson-28": chain(
    b("controls_for", { VAR: { id: "i" } as unknown as string }, {
      FROM: num(60),
      TO: num(300),
      BY: num(30),
      DO: val(
        chain(
          b("snaplab_servo360", { PIN: "P1" }, { ANGLE: val(b("variables_get", { VAR: { id: "i" } as unknown as string })) }),
          wait(1),
          b("snaplab_keep_brightest", {}, { LIGHT: val(b("snaplab_module_light")), ANGLE: val(b("variables_get", { VAR: { id: "i" } as unknown as string })) }),
        ),
      ),
    }),
    b("snaplab_servo360", { PIN: "P1" }, { ANGLE: val(b("snaplab_best_angle")) }),
    b("snaplab_tube_show", {}, { VALUE: val(b("snaplab_module_light")) }),
  ),
};

function run(program: BlockNode, inputs: () => Inputs, steps = 40) {
  const out = createOutputs();
  const ctx: ExecContext = { inputs, out, now: () => 0, changed: () => undefined };
  const gen = execute([program], ctx);
  for (let i = 0; i < steps; i++) if (gen.next().done) break;
  return out;
}
const idle = { light: 0, temp: 0, distance: 0 };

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

describe("World of Module lessons", () => {
  it("wire every part to a socket of the World of Module board", () => {
    for (const id of IDS) {
      const lesson = getLessonById(id)!;
      expect(lesson.kit).toBe("wom-sensor");
      for (const part of lesson.hardwarePorts) expect(part.port in WOM_PORT_REFERENCE, `${id} ${part.port}`).toBe(true);
    }
  });

  it("offer every block their solution needs", () => {
    for (const id of IDS) {
      const lesson = getLessonById(id)!;
      const offered = new Set(flattenToolbox(buildToolbox(lesson.defaultBlocklyBlocks, [], id)).map((x) => x.type));
      for (const type of typesIn(SOLUTIONS[id])) {
        if (type !== "math_number") expect(offered.has(type), `${id} is missing ${type}`).toBe(true);
      }
    }
  });

  it("door: opens with a light for a visitor and closes without one", () => {
    const open = run(SOLUTIONS["lesson-25"], () => ({ ...idle, pir: true }), 1);
    expect([open.servo.P1, open.servo.P2, open.moduleRgb]).toEqual([270, 80, "WHITE"]);
    const closed = run(SOLUTIONS["lesson-25"], () => ({ ...idle, pir: false }), 3);
    expect([closed.servo.P1, closed.servo.P2, closed.moduleRgb]).toEqual([180, 180, "OFF"]);
  });

  it("piggy bank: one coin that covers the sensor for a while counts once", () => {
    let reads = 0;
    const out = run(SOLUTIONS["lesson-26"], () => ({ ...idle, irBlocked: reads++ < 20 }), 80);
    expect(out.tube).toBe(1);
  });

  it("wiper: the joystick reaches both edges of the glass", () => {
    expect(run(SOLUTIONS["lesson-27"], () => ({ ...idle, rocker: "LEFT" }), 2).servo.P1).toBe(130);
    expect(run(SOLUTIONS["lesson-27"], () => ({ ...idle, rocker: "RIGHT" }), 2).servo.P1).toBe(230);
  });

  it("sunflower: ends at the brightest angle it scanned", () => {
    const out = createOutputs();
    const ctx: ExecContext = {
      inputs: () => ({ ...idle, moduleLight: 950 - Math.abs((out.servo.P1 ?? 180) - 240) * 5 }),
      out,
      now: () => 0,
      changed: () => undefined,
    };
    const gen = execute([SOLUTIONS["lesson-28"]], ctx);
    for (let i = 0; i < 100; i++) if (gen.next().done) break;
    expect(out.servo.P1).toBe(240);
    expect(out.tube).toBe(950);
  });

  it("generate MicroPython that drives the documented pins", () => {
    registerSnapLabBlocks();
    const code = (root: BlockNode) => {
      const ws = new Blockly.Workspace();
      try {
        if (JSON.stringify(root).includes("variables_get")) ws.getVariableMap().createVariable("i", "", "i");
        Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{ ...root, x: 0, y: 0 }] } }, ws);
        return generateMicroPython(ws, "Test", "v1").code;
      } finally {
        ws.dispose();
      }
    };
    const door = code(SOLUTIONS["lesson-25"]);
    for (const line of ["pin0.read_digital()", 'servo360("P2", 80)', "pin13.write_digital(r)"]) expect(door).toContain(line);
    const bank = code(SOLUTIONS["lesson-26"]);
    for (const line of ["pin2.read_digital() == 0", "memory_add(1)", "tube_show(memory_get())", "while ir_blocked():", "i2c.write(0x24"]) expect(bank).toContain(line);
    const wiper = code(SOLUTIONS["lesson-27"]);
    for (const line of ["display.off()", 'rocker_is("LEFT")', "module_button_pressed()"]) expect(wiper).toContain(line);
    const flower = code(SOLUTIONS["lesson-28"]);
    for (const line of ["keep_brightest(read_module_light(), i)", 'servo360("P1", best_angle())']) expect(flower).toContain(line);
    expect(flower).not.toContain("while True");
  });
});
