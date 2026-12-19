import { describe, expect, it } from "vitest";
import { buildToolbox, flattenToolbox } from "@/lib/blockly/blocks";
import {
  blocks as B, createOutputs, execute, executeEvent, hasEventHandler, type BlockNode, type EventKind, type ExecContext, type Inputs,
  type LedDisplay, type Outputs, type RadioMessage,
} from "@/lib/blockly/interpreter";
import { evaluateWinCondition } from "@/lib/evaluator/evaluate";
import type { TelemetryFrame } from "@/lib/evaluator/types";
import { getLessonById, SNAPLAB_CURRICULUM } from "@/lib/lessons-data/curriculum";
import { MICROBIT_PROJECTS } from "@/lib/lessons-data/microbit-projects";
import { tabOfLesson } from "@/lib/lessons-data/numbering";
import { PROJECT_SPECS } from "@/components/simulations/ProjectSims";
import type { BoardView, ProjectControl, ProjectSpec, ProjectState, SimApi } from "@/components/simulations/ProjectSim";

const { b } = B;
const num = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
const blk = (node: BlockNode) => ({ block: node });
const chain = (...nodes: BlockNode[]): BlockNode => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = { block: nodes[i + 1] };
  return nodes[0];
};
const body = (...nodes: BlockNode[]) => ({ DO: blk(chain(...nodes)) });
const onStart = (...nodes: BlockNode[]) => b("snaplab_on_start", {}, body(...nodes));
const forever = (...nodes: BlockNode[]) => b("snaplab_forever", {}, body(...nodes));
const onButton = (btn: string, ...nodes: BlockNode[]) => b("snaplab_on_button_pressed", { BTN: btn }, body(...nodes));
const onPin = (pin: string, ...nodes: BlockNode[]) => b("snaplab_on_pin_pressed", { PIN: pin }, body(...nodes));
const onGesture = (g: string, ...nodes: BlockNode[]) => b("snaplab_on_gesture", { GESTURE: g }, body(...nodes));
const onRadio = (...nodes: BlockNode[]) => b("snaplab_on_radio_number", {}, body(...nodes));
const servo = (pin: string, angle: number | BlockNode) => b("snaplab_servo_write_pin", { PIN: pin }, { ANGLE: typeof angle === "number" ? num(angle) : blk(angle) });
const run = (pin: string, speed: number) => b("snaplab_servo_run_pin", { PIN: pin }, { SPEED: num(speed) });
const stop = (pin: string) => b("snaplab_servo_stop_pin", { PIN: pin });
const wait = (ms: number) => b("snaplab_wait_ms", { MS: ms });
const write = (pin: string, v: number) => b("snaplab_digital_write_pin", { PIN: pin }, { VALUE: num(v) });
const v = (id: string) => b("variables_get", { VAR: { id } });
const set = (id: string, value: number | BlockNode) => b("variables_set", { VAR: { id } }, { VALUE: typeof value === "number" ? num(value) : blk(value) });
const change = (id: string, by: number) => b("math_change", { VAR: { id } }, { DELTA: num(by) });
const cmp = (op: string, a: BlockNode, value: number | BlockNode) => b("logic_compare", { OP: op }, { A: blk(a), B: typeof value === "number" ? num(value) : blk(value) });
const ifThen = (cond: BlockNode, ...nodes: BlockNode[]) => b("controls_if", {}, { IF0: blk(cond), DO0: blk(chain(...nodes)) });
const whileDo = (cond: BlockNode, ...nodes: BlockNode[]) => b("controls_whileUntil", { MODE: "WHILE" }, { BOOL: blk(cond), DO: blk(chain(...nodes)) });
const icon = (name: string) => b("snaplab_show_icon", { ICON: name });
const send = (n: number) => b("snaplab_radio_send_number", {}, { VALUE: num(n) });
const group = (g: number) => b("snaplab_radio_set_group", { GROUP: g });
const leds = (rows: string) => b("snaplab_show_leds", Object.fromEntries([...rows.replace(/[^#.]/g, "")].map((c, i) => [`L${i}`, c === "#"])));
const analog = (pin: string) => b("snaplab_analog_read_pin", { PIN: pin });

/** A working program for each project, built only from the blocks the lesson offers (the MakeCode project, in SnapLab blocks). */
export const PROJECT_SOLUTIONS: Record<string, BlockNode[]> = {
  "project-01": [onButton("A", servo("P0", 0), wait(500), servo("P0", 180), wait(500))],
  "project-02": [forever(
    b("snaplab_plot_bar_graph", {}, { VALUE: blk(b("snaplab_light_level")), HIGH: num(255) }),
    servo("P0", b("snaplab_map_value", { IN_MIN: 0, IN_MAX: 255, OUT_MIN: 95, OUT_MAX: 175 }, { VALUE: blk(b("snaplab_light_level")) })),
  )],
  "project-03": [
    onStart(servo("P0", 135), servo("P1", 135)),
    forever(whileDo(b("snaplab_pin_is_pressed", { PIN: "P2" }), servo("P0", 45), servo("P1", 45), wait(250), servo("P0", 135), servo("P1", 135), wait(250))),
  ],
  "project-04": [
    forever(b("snaplab_plot_bar_graph", {}, { VALUE: blk(analog("P0")), HIGH: num(1023) })),
    onButton("A", b("snaplab_show_number", {}, { VALUE: blk(analog("P0")) })),
  ],
  "project-05": [
    onStart(servo("P0", 90)),
    forever(ifThen(cmp("LT", b("snaplab_light_level"), 40), set("flashes", 5))),
    forever(ifThen(
      cmp("GT", v("flashes"), 0),
      servo("P0", 180),
      whileDo(cmp("GT", v("flashes"), 0), write("P1", 1), write("P2", 0), wait(300), write("P1", 0), write("P2", 1), wait(300), change("flashes", -1)),
      write("P1", 0), write("P2", 0), servo("P0", 90),
    )),
    onButton("A", b("snaplab_show_number", {}, { VALUE: blk(b("snaplab_light_level")) })),
    onButton("B", set("flashes", 5)),
  ],
  "project-06": [
    onStart(leds("..... ..... ..#.. ..... .....")),
    onPin("P0", set("t0", b("snaplab_running_time")), leds("#.... #.... #.... #.... #....")),
    onPin("P1", set("t1", b("snaplab_running_time")), leds("#...# #...# #...# #...# #...#"),
      b("snaplab_show_number", {}, { VALUE: blk(b("math_arithmetic", { OP: "MINUS" }, { A: blk(v("t1")), B: blk(v("t0")) })) })),
  ],
  "project-07": [forever(
    set("reading", analog("P0")),
    b("snaplab_plot_bar_graph", {}, { VALUE: blk(v("reading")), HIGH: num(1023) }),
    ifThen(cmp("LT", v("reading"), 500), icon("UMBRELLA"), servo("P2", 0), wait(3000), servo("P2", 80), wait(3000)),
  )],
  "project-08": [
    onStart(set("env", 25), set("temp", 25)),
    onPin("P0", set("env", 120), b("snaplab_show_text", { TEXT: "KHI" })),
    onPin("P1", set("env", 25), b("snaplab_show_text", { TEXT: "LONG" })),
    onPin("P2", set("env", -20), b("snaplab_show_text", { TEXT: "RAN" })),
    onGesture("SHAKE", change("temp", 50), icon("TRIANGLE")),
    forever(
      { ...b("controls_if", {}, { IF0: blk(cmp("LT", v("temp"), v("env"))), DO0: blk(change("temp", 20)), ELSE: blk(change("temp", -20)) }), extraState: { hasElse: true } },
      { extraState: { elseIfCount: 1, hasElse: true }, ...b("controls_if", {}, {
        IF0: blk(cmp("LT", v("temp"), 0)), DO0: blk(icon("SQUARE")),
        IF1: blk(cmp("LT", v("temp"), 100)), DO1: blk(icon("UMBRELLA")),
        ELSE: blk(icon("CHESSBOARD")),
      }) },
      b("snaplab_clear_screen"),
      wait(100),
    ),
  ],
  "project-09": [
    onStart(group(1)),
    onButton("A", send(0)),
    onRadio(servo("P0", 0), wait(500), servo("P0", 180), wait(500)),
  ],
  "project-10": [
    b("procedures_defnoreturn", { NAME: "mua" }, { STACK: blk(chain(run("P1", 100), wait(4000), stop("P1"), wait(1000), run("P1", -100), wait(4000), stop("P1"))) }),
    forever(
      whileDo(b("snaplab_button_is_pressed", { BTN: "A" }), run("P1", 100)),
      stop("P1"),
      whileDo(b("snaplab_button_is_pressed", { BTN: "B" }), run("P1", -100)),
      stop("P1"),
      ifThen(
        b("logic_operation", { OP: "AND" }, { A: blk(b("snaplab_logo_is_pressed")), B: blk(cmp("GT", b("snaplab_read_sound_level"), 128)) }),
        { type: "procedures_callnoreturn", extraState: { name: "mua" } },
      ),
    ),
  ],
  "project-11": [
    onStart(group(1)),
    onGesture("LOGO_DOWN", send(0), icon("ARROW_UP")),
    onGesture("TILT_LEFT", send(3)),
    onGesture("TILT_RIGHT", send(2)),
    onButton("AB", send(4)),
    onRadio(
      ifThen(cmp("EQ", b("snaplab_radio_received_number"), 0), run("P0", 100), run("P1", 100)),
      ifThen(cmp("EQ", b("snaplab_radio_received_number"), 3), stop("P0"), run("P1", 100)),
      ifThen(cmp("EQ", b("snaplab_radio_received_number"), 2), run("P0", 100), stop("P1")),
      ifThen(cmp("EQ", b("snaplab_radio_received_number"), 4), stop("P0"), stop("P1")),
    ),
  ],
  "project-12": [
    onStart(group(1)),
    b("snaplab_on_ml_start", { ACTION: "TOSS" }, body(icon("STICK_FIGURE"), send(1))),
    b("snaplab_on_ml_start", { ACTION: "KICK" }, body(icon("SWORD"), send(2))),
    onRadio(change("score", 1), b("snaplab_show_number", {}, { VALUE: blk(v("score")) })),
  ],
};

// ---- A headless copy of ProjectSim: same inputs, same records, virtual time ------------------------------------------

const LIGHT = 1000 / 255;
type Task = { gen: Generator<number, void>; wake: number; order: number };

class Board {
  out: Outputs = createOutputs();
  vars = new Map<string, number>();
  radio = { number: 0, text: "" };
  displayLog: BoardView["displayLog"] = [];
  servoLog: BoardView["servoLog"] = [];
  heard = 0;
  private lastDisplay: LedDisplay | null = null;
  private lastServo: Record<string, number> = {};
  constructor(private sim: Harness, readonly index: number) {}
  ctx(): ExecContext {
    return {
      inputs: () => this.sim.inputsFor(this.index), out: this.out, now: () => this.sim.t, changed: () => undefined,
      vars: this.vars, radio: this.radio, startedAt: 0, send: (msg) => this.sim.send(this.index, msg),
    };
  }
  /** Like a render of ProjectSim: what the board shows after a step. */
  record() {
    if (this.out.display !== this.lastDisplay) {
      this.lastDisplay = this.out.display;
      if (this.out.display.kind !== "none") this.displayLog.push({ t: this.sim.t, kind: this.out.display.kind, value: this.out.display.value });
    }
    for (const [pin, angle] of Object.entries(this.out.servo)) {
      if (this.lastServo[pin] !== angle) {
        this.lastServo[pin] = angle;
        this.servoLog.push({ t: this.sim.t, pin, angle });
      }
    }
  }
  view(): BoardView {
    return {
      display: this.out.display, servo: { ...this.out.servo }, servoSpeed: { ...this.out.servoSpeed }, pins: { ...this.out.pins },
      lastNumber: this.out.lastNumber, displayLog: this.displayLog, servoLog: this.servoLog, heard: this.heard,
    };
  }
}

class Harness {
  t = 0;
  boards: Board[];
  values: Record<string, number>;
  held: Record<string, boolean> = {};
  presses: Record<string, number> = {};
  store: Record<string, number | string | boolean> = {};
  radioLog: ProjectState["radioLog"] = [];
  frames: TelemetryFrame[] = [];
  private tasks: (Task & { board: Board | null; fn?: () => void })[] = [];
  private order = 0;
  private shake = false;
  private ml = "STILL";

  constructor(readonly spec: ProjectSpec, readonly stacks: BlockNode[]) {
    this.values = Object.fromEntries((spec.sliders ?? []).map((s) => [s.key, s.init]));
    this.boards = (spec.twoBoards ? [0, 1] : [0]).map((i) => new Board(this, i));
    for (const board of this.boards) this.add(execute(stacks, board.ctx()), 0, board);
  }
  private add(gen: Generator<number, void>, wake: number, board: Board | null) {
    this.tasks.push({ gen, wake, order: this.order++, board });
  }
  private at(ms: number, fn: () => void) {
    this.tasks.push({ gen: (function* () {})(), wake: this.t + ms, order: this.order++, board: null, fn });
  }
  inputsFor(index: number): Inputs {
    const v = this.values;
    const analog: Record<string, number> = {};
    for (const pin of ["P0", "P1", "P2"]) if (pin in v) analog[pin] = v[pin];
    const env: Inputs = { light: (v.light ?? 128) * LIGHT, temp: 22, distance: 0, sound: v.sound ?? 0, analog };
    const extra = this.spec.inputs?.(this.state()) ?? {};
    if (index > 0) return { ...env, ...extra, analog: { ...env.analog, ...extra.analog } };
    const shake = this.shake;
    this.shake = false;
    const h = this.held;
    const base: Inputs = {
      ...env, shake, logoTouched: Boolean(h.logo), mlLabel: this.ml,
      pinTouched: { P0: Boolean(h.P0), P1: Boolean(h.P1), P2: Boolean(h.P2) }, buttonsDown: { A: Boolean(h.A), B: Boolean(h.B) },
    };
    return { ...base, ...extra, analog: { ...base.analog, ...extra.analog } };
  }
  send(from: number, msg: RadioMessage) {
    this.radioLog.push({ t: this.t, from, kind: msg.kind, value: msg.value });
    const to = this.boards[1 - from];
    if (!to) return;
    this.at(20, () => {
      if (msg.group !== to.out.radioGroup) return;
      to.heard++;
      if (msg.kind === "number") to.radio.number = Number(msg.value);
      else to.radio.text = String(msg.value);
      this.fireOn(to, msg.kind === "number" ? "radio-number" : "radio-string", "");
    });
  }
  private fireOn(board: Board, kind: EventKind, key: string) {
    if (hasEventHandler(this.stacks, kind, key)) this.add(executeEvent(this.stacks, kind, key, board.ctx()), this.t, board);
  }
  fire(kind: EventKind, key: string) {
    this.fireOn(this.boards[0], kind, key);
  }
  api(): SimApi {
    return {
      fire: (kind, key) => this.fire(kind, key),
      touchPin: (pin, ms) => {
        this.presses[pin] = (this.presses[pin] ?? 0) + 1;
        this.held[pin] = true;
        this.fire("pin", pin);
        this.at(ms, () => (this.held[pin] = false));
      },
      setValue: (key, value) => (this.values[key] = value),
      store: this.store,
      now: () => this.t,
      later: (ms, fn) => this.at(ms, fn),
    };
  }
  state(): ProjectState {
    return {
      boards: this.boards.map((bd) => bd.view()), values: this.values, held: { ...this.held }, presses: { ...this.presses },
      elapsedMs: this.t, store: this.store, radioLog: this.radioLog, running: true,
    };
  }
  /** The same press as ProjectSim's buttons. `holdMs` keeps a held control down that long. */
  press(match: (c: ProjectControl) => boolean, holdMs = 200) {
    const c = this.spec.controls.find(match);
    if (!c) throw new Error("no such control");
    const count = (key: string) => (this.presses[key] = (this.presses[key] ?? 0) + 1);
    switch (c.kind) {
      case "button": {
        count(c.key);
        const keys = c.key === "AB" ? ["A", "B"] : [c.key];
        keys.forEach((k) => (this.held[k] = true));
        this.fire("button", c.key);
        this.at(holdMs, () => keys.forEach((k) => (this.held[k] = false)));
        break;
      }
      case "pin":
        count(c.pin);
        this.held[c.pin] = true;
        this.fire("pin", c.pin);
        this.at(holdMs, () => (this.held[c.pin] = false));
        break;
      case "logo":
        count("logo");
        this.held.logo = true;
        this.fire("logo", "");
        this.at(holdMs, () => (this.held.logo = false));
        break;
      case "gesture":
        count(c.key);
        if (c.key === "SHAKE") this.shake = true;
        this.fire("gesture", c.key);
        break;
      case "ml":
        count(c.action);
        this.at(600, () => {
          this.ml = c.action;
          this.store.mlLast = c.action;
          this.store[`ml_${c.action}`] = (Number(this.store[`ml_${c.action}`]) || 0) + 1;
          this.fire("ml", c.action);
          this.at(1200, () => (this.ml = "STILL"));
        });
        break;
      case "action":
        count(c.label);
        c.run(this.api());
        break;
    }
  }
  /** Runs the boards until `until` ms; ticks the world and reads the judge every 100 ms, like the page does. */
  runUntil(until: number) {
    while (this.t <= until) {
      const nextFrame = Math.floor(this.t / 100) * 100 + 100;
      this.tasks.sort((a, c) => a.wake - c.wake || a.order - c.order);
      const task = this.tasks[0];
      if (task && task.wake < nextFrame) {
        this.t = Math.max(this.t, task.wake);
        if (task.fn) {
          this.tasks.shift();
          task.fn();
          continue;
        }
        const r = task.gen.next();
        if (r.done) this.tasks.shift();
        else {
          task.wake = this.t + Math.max(1, r.value);
          task.order = this.order++;
        }
        task.board?.record();
        continue;
      }
      this.t = nextFrame;
      this.spec.tick?.(this.state(), this.api());
      const data = this.spec.judge(this.state());
      this.frames.push({ id: this.frames.length + 1, receivedAt: this.t, raw: JSON.stringify(data), data, source: "student" });
    }
  }
  result() {
    const lesson = getLessonById(this.lessonId)!;
    return evaluateWinCondition(lesson.winCondition, this.frames);
  }
  lessonId = "";
}

function harness(id: string) {
  const h = new Harness(PROJECT_SPECS[id], PROJECT_SOLUTIONS[id]);
  h.lessonId = id;
  return h;
}
const button = (key: string) => (c: ProjectControl) => c.kind === "button" && c.key === key;
const pin = (p: string) => (c: ProjectControl) => c.kind === "pin" && c.pin === p;
const gesture = (key: string) => (c: ProjectControl) => c.kind === "gesture" && c.key === key;
const action = (part: string) => (c: ProjectControl) => c.kind === "action" && c.label.includes(part);
const ml = (a: string) => (c: ProjectControl) => c.kind === "ml" && c.action === a;

/** Schedules presses at the given times while the boards run. */
function play(h: Harness, script: [number, () => void][], until: number) {
  for (const [t, fn] of [...script].sort((a, c) => a[0] - c[0])) {
    h.runUntil(t - 1);
    fn();
  }
  h.runUntil(until);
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

describe("the MakeCode projects", () => {
  it("are 12 lessons in the projects tab, on levels 2-4, each with a simulation and a reference program", () => {
    expect(MICROBIT_PROJECTS.map((l) => l.id)).toEqual(Array.from({ length: 12 }, (_, i) => `project-${String(i + 1).padStart(2, "0")}`));
    for (const l of SNAPLAB_CURRICULUM.filter((x) => x.kit === "microbit-projects")) {
      expect(tabOfLesson(l), l.id).toBe("microbit");
      expect([2, 3, 4]).toContain(l.level);
      expect(PROJECT_SPECS[l.id], l.id).toBeDefined();
      expect(PROJECT_SOLUTIONS[l.id], l.id).toBeDefined();
      expect(l.aiTutor.socraticSystemPrompt).toContain(`Bài ${l.lessonNumber}:`);
    }
  });

  it("offers every block the reference program needs", () => {
    for (const lesson of MICROBIT_PROJECTS) {
      const solution = PROJECT_SOLUTIONS[lesson.id];
      const procs = solution.filter((s) => s.type === "procedures_defnoreturn").map((s) => String(s.fields?.NAME));
      const offered = new Set(flattenToolbox(buildToolbox(lesson.defaultBlocklyBlocks, procs, lesson.id)).map((x) => x.type));
      for (const stack of solution) {
        for (const type of typesIn(stack)) {
          if (type === "math_number") continue;
          expect(offered.has(type), `${lesson.id} is missing ${type}`).toBe(true);
        }
      }
    }
  });

  it("1 inchworm: three presses of A, three steps", () => {
    const h = harness("project-01");
    play(h, [[300, () => h.press(button("A"))], [1600, () => h.press(button("A"))], [2900, () => h.press(button("A"))]], 4500);
    expect(h.result().status).toBe("passed");
  });

  it("1 inchworm: without the pauses the worm does not move", () => {
    const h = new Harness(PROJECT_SPECS["project-01"], [onButton("A", servo("P0", 0), servo("P0", 180))]);
    h.lessonId = "project-01";
    play(h, [[300, () => h.press(button("A"))], [1600, () => h.press(button("A"))], [2900, () => h.press(button("A"))]], 4500);
    expect(h.result().status).not.toBe("passed");
  });

  it("2 milk carton robot: mouth open in the dark, closed in bright light", () => {
    const h = harness("project-02");
    play(h, [[500, () => (h.values.light = 5)], [1500, () => (h.values.light = 250)]], 2500);
    expect(h.result().status).toBe("passed");
  });

  it("2 milk carton robot: the raw light level as the angle is not enough", () => {
    const h = new Harness(PROJECT_SPECS["project-02"], [forever(
      b("snaplab_plot_bar_graph", {}, { VALUE: blk(b("snaplab_light_level")), HIGH: num(255) }),
      servo("P0", b("snaplab_light_level")),
    )]);
    h.lessonId = "project-02";
    play(h, [[500, () => (h.values.light = 5)], [1500, () => (h.values.light = 250)]], 2500);
    expect(h.result().status).not.toBe("passed");
  });

  it("3 ticklebot: wiggles while touched, rests after", () => {
    const h = harness("project-03");
    play(h, [[500, () => h.press(pin("P2"), 2000)]], 5000);
    expect(h.result().status).toBe("passed");
  });

  it("4 soil moisture: three soils read out with A", () => {
    const h = harness("project-04");
    const at = (t: number, value: number): [number, () => void][] => [[t, () => (h.values.P0 = value)], [t + 300, () => h.press(button("A"))]];
    play(h, [...at(500, 120), ...at(3000, 480), ...at(5500, 880)], 8000);
    expect(h.result().status).toBe("passed");
  });

  it("5 railway crossing: open, warning while the train passes, open again", () => {
    const h = harness("project-05");
    play(h, [[1500, () => h.press(action("tàu"))]], 14000);
    expect(h.result().status).toBe("passed");
  });

  it("6 timing gates: the time between the gates, on two slopes", () => {
    const h = harness("project-06");
    play(h, [[500, () => h.press(action("thấp"))], [5000, () => h.press(action("cao"))]], 8500);
    expect(h.result().status).toBe("passed");
  });

  it("6 timing gates: showing the second time alone is wrong", () => {
    const h = new Harness(PROJECT_SPECS["project-06"], [onPin("P1", b("snaplab_show_number", {}, { VALUE: blk(b("snaplab_running_time")) }))]);
    h.lessonId = "project-06";
    play(h, [[500, () => h.press(action("thấp"))], [5000, () => h.press(action("cao"))]], 8500);
    expect(h.result().status).not.toBe("passed");
  });

  it("7 plant watering: waters when dry, stops, waters again", () => {
    const h = harness("project-07");
    h.runUntil(22000);
    expect(h.result().status).toBe("passed");
  });

  it("8 states of matter: liquid, gas and solid each show their picture", () => {
    const h = harness("project-08");
    play(h, [[500, () => h.press(pin("P1"))], [3000, () => h.press(pin("P0"))], [9000, () => h.press(pin("P2"))]], 18000);
    expect(h.result().status).toBe("passed");
  });

  it("9 milky monster: three presses on the first board, three gulps on the second", () => {
    const h = harness("project-09");
    play(h, [[500, () => h.press(button("A"))], [2000, () => h.press(button("A"))], [3500, () => h.press(button("A"))]], 5500);
    expect(h.result().status).toBe("passed");
  });

  it("9 milky monster: different radio groups hear nothing", () => {
    const h = new Harness(PROJECT_SPECS["project-09"], [onButton("A", group(1), send(0)), onRadio(servo("P0", 0), wait(500), servo("P0", 180), wait(500))]);
    h.lessonId = "project-09";
    play(h, [[500, () => h.press(button("A"))], [2000, () => h.press(button("A"))], [3500, () => h.press(button("A"))]], 5500);
    expect(h.result().status).not.toBe("passed");
  });

  it("10 octobot: A forward, B backward, logo + clap dances", () => {
    const h = harness("project-10");
    play(h, [
      [500, () => h.press(button("A"), 1000)],
      [2500, () => h.press(button("B"), 1000)],
      [4500, () => (h.held.logo = true)],
      [4600, () => h.press(action("Vỗ tay"))],
      [6500, () => (h.held.logo = false)],
    ], 16000);
    expect(h.result().status).toBe("passed");
  });

  it("11 unicorn: forward, left, right and stop by radio", () => {
    const h = harness("project-11");
    play(h, [
      [500, () => h.press(gesture("LOGO_DOWN"))],
      [2000, () => h.press(gesture("TILT_LEFT"))],
      [3500, () => h.press(gesture("TILT_RIGHT"))],
      [5000, () => h.press(button("AB"))],
    ], 6500);
    expect(h.result().status).toBe("passed");
  });

  it("12 AI trainer: the scoreboard counts tosses and kicks but not standing still", () => {
    const h = harness("project-12");
    const moves = ["TOSS", "KICK", "TOSS", "STILL", "KICK", "TOSS"];
    play(h, moves.map((m, i) => [500 + i * 1500, () => h.press(ml(m))] as [number, () => void]), 10500);
    expect(h.result().status).toBe("passed");
  });

  it("12 AI trainer: a scoreboard that also counts standing still is wrong", () => {
    const h = new Harness(PROJECT_SPECS["project-12"], [
      ...PROJECT_SOLUTIONS["project-12"].slice(0, 3),
      b("snaplab_on_ml_start", { ACTION: "STILL" }, body(send(3))),
      onRadio(change("score", 1), b("snaplab_show_number", {}, { VALUE: blk(v("score")) })),
    ]);
    h.lessonId = "project-12";
    const moves = ["STILL", "TOSS", "STILL", "KICK", "STILL", "TOSS", "STILL", "KICK", "TOSS"];
    play(h, moves.map((m, i) => [500 + i * 1500, () => h.press(ml(m))] as [number, () => void]), 15000);
    expect(h.result().status).not.toBe("passed");
  });
});
