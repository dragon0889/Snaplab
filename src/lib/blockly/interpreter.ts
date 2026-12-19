import { displayPattern, toLedText } from "@/lib/microbit/led-patterns";

/**
 * A small in-browser interpreter for the student's Blockly program.
 * It runs the serialized workspace against simulated sensors, so a simulation can react to the same blocks
 * that generate the MicroPython code. Blocks it does not know are skipped.
 */

export interface BlockNode {
  type: string;
  fields?: Record<string, unknown>;
  /** Blockly stores a procedure call's target name here, and the shape of a mutated `controls_if`. */
  extraState?: { name?: string; elseIfCount?: number; hasElse?: boolean };
  inputs?: Record<string, { block?: BlockNode; shadow?: BlockNode }>;
  next?: { block?: BlockNode };
  x?: number;
  y?: number;
}

/** The shape of `Blockly.serialization.workspaces.save()` that we rely on. */
export interface SerializedWorkspace {
  blocks?: { blocks?: BlockNode[] };
}

export interface Inputs {
  light: number;
  temp: number;
  distance: number;
  /** What the camera sees: "NONE" | "FIST" | "OPEN" | "ONE_FINGER" | "THUMB_UP" | "PEACE". */
  gesture?: string;
  /** The latest recognised sentence (lowercase), for "speech contains word" blocks. */
  speech?: string;
  /** True for one read right after the micro:bit was shaken (the simulation consumes the flag). */
  shake?: boolean;
  /** Tilt left/right in degrees, -90..90. */
  tiltX?: number;
  /** Compass heading in degrees, 0..359. */
  heading?: number;
  /** Microphone level, 0..255 (micro:bit V2). */
  sound?: number;
  /** What the lesson's AI model answers for the movement right now: "STILL" | "WAVE" | "SHAKE". */
  mlLabel?: string;
  /** True while the touch logo is pressed (micro:bit V2). */
  logoTouched?: boolean;
  /** World of Module kit: the human body (PIR) sensor sees someone. */
  pir?: boolean;
  /** The infrared module has something in front of it. */
  irBlocked?: boolean;
  /** Where the joystick module is pushed. */
  rocker?: "NONE" | "LEFT" | "RIGHT" | "UP" | "DOWN";
  /** The plug-in button module is held down. */
  moduleButton?: boolean;
  /** The plug-in light module, 0..1023 (brighter is higher). */
  moduleLight?: number;
  /** Edge pins being touched right now (foil, a finger, a nail in wet soil): "P0" | "P1" | "P2". */
  pinTouched?: Record<string, boolean>;
  /** Analog reading of an edge pin, 0..1023. */
  analog?: Record<string, number>;
  /** Buttons held down right now, for "button A is pressed". */
  buttonsDown?: { A?: boolean; B?: boolean };
}

/** What the 5x5 LED matrix shows. */
export interface LedDisplay {
  /** "leds" = a 5x5 picture drawn by the program, `value` is 25 characters of "0"/"1", row by row. */
  kind: "none" | "number" | "icon" | "text" | "leds";
  value: string | number;
}

/** One radio packet between simulated boards (MakeCode "radio send number / string"). */
export interface RadioMessage {
  group: number;
  kind: "number" | "string";
  value: number | string;
}

export interface Outputs {
  rgb: "RED" | "GREEN" | "YELLOW" | "OFF";
  /** Timestamp (ms) until which the buzzer is on. */
  beepUntil: number;
  beepCount: number;
  toneHz: number | null;
  dashboard: Record<string, number | string>;
  servo: Record<string, number>;
  /** DC motor speed per port, in percent (0..100) like the generated `set_motor`. */
  motor: Record<string, number>;
  display: LedDisplay;
  /** Set once the program ran the compass calibration. */
  compassCalibrated: boolean;
  /** The plug-in RGB light module ("OFF", "WHITE", ...). */
  moduleRgb: string;
  /** What the 4-digit display module shows; null while it is blank. */
  tube: number | null;
  /** The one number the "remember" blocks keep. */
  memory: number;
  /** Brightest reading seen by `snaplab_keep_brightest`, and the angle it was taken at. */
  best: { light: number; angle: number };
  /** Digital output on the edge pins ("P0".."P2"): 0 or 1. */
  pins: Record<string, number>;
  /** Continuous-rotation servo speed on an edge pin, -100..100 (0 = stopped). */
  servoSpeed: Record<string, number>;
  /** MakeCode "radio set group". */
  radioGroup: number;
  /** The last number the program showed, so a simulation can read it while the digits are still scrolling. */
  lastNumber: number | null;
}

export const createOutputs = (): Outputs => ({ rgb: "OFF", beepUntil: 0, beepCount: 0, toneHz: null, dashboard: {}, servo: {}, motor: {}, display: { kind: "none", value: "" }, compassCalibrated: false, moduleRgb: "OFF", tube: null, memory: 0, best: { light: -1, angle: 0 }, pins: {}, servoSpeed: {}, radioGroup: 0, lastNumber: null });

export interface ExecContext {
  inputs: () => Inputs;
  out: Outputs;
  now: () => number;
  /** Called after any output changed. */
  changed: () => void;
  /** Blockly variables (by id), created on demand. */
  vars?: Map<string, number>;
  /** User-defined functions (by name), collected when a program starts. */
  procs?: Map<string, BlockNode | undefined>;
  /** The message a "when radio receives" handler is answering. */
  radio?: { number: number; text: string };
  /** Hands a packet to the radio of the other simulated boards. */
  send?: (msg: RadioMessage) => void;
  /** When the program started (ms, same clock as `now`), for "running time". */
  startedAt?: number;
  /** True for programs run like MakeCode (see `usesEventRuntime`): numbers scroll digit by digit, as on the board. */
  makecode?: boolean;
}

const MAX_OPS_BETWEEN_WAITS = 5000;
/** MakeCode's "show icon" and "show leds" keep the picture up for a moment before the next block runs. */
export const MAKECODE_ICON_PAUSE_MS = 600;
export const MAKECODE_LEDS_PAUSE_MS = 400;
const BEEP_MS = 150;
const MAX_CALL_DEPTH = 20;
const DRIVE_SPEED = 60;
/** Wheel speeds (percent) per `snaplab_drive_motors` direction; turns spin the wheels in opposite directions. */
const DRIVE_WHEELS: Record<string, [number, number]> = {
  FORWARD: [DRIVE_SPEED, DRIVE_SPEED],
  BACKWARD: [-DRIVE_SPEED, -DRIVE_SPEED],
  LEFT: [-DRIVE_SPEED, DRIVE_SPEED],
  RIGHT: [DRIVE_SPEED, -DRIVE_SPEED],
  STOP: [0, 0],
};
const SENSOR_BLOCKS = new Set([
  "snaplab_read_light", "snaplab_read_temp", "snaplab_read_ultrasonic_cm",
  "snaplab_ai_hand_gesture_is", "snaplab_ai_speech_contains",
  "snaplab_read_tilt_x", "snaplab_read_compass_heading", "snaplab_read_sound_level",
  "snaplab_on_shake", "snaplab_on_logo_touched",
  "snaplab_pir_detected", "snaplab_ir_blocked", "snaplab_rocker_is", "snaplab_module_button",
  "snaplab_module_ultrasonic_cm", "snaplab_ml_label_is",
]);

export class ProgramTooFastError extends Error {
  constructor() {
    super("Chương trình lặp quá nhanh: con thử thêm khối Chờ vào vòng lặp nhé!");
  }
}

export function extractStacks(state: SerializedWorkspace | null | undefined): BlockNode[] {
  const top = (state?.blocks?.blocks ?? []).filter((n): n is BlockNode => Boolean(n));
  return top.sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0));
}

function walk(node: BlockNode | undefined, visit: (n: BlockNode) => void) {
  for (let n = node; n; n = n.next?.block) {
    visit(n);
    for (const input of Object.values(n.inputs ?? {})) {
      walk(input.block, visit);
      walk(input.shadow, visit);
    }
  }
}

export function countBlocks(stacks: BlockNode[]): number {
  let count = 0;
  stacks.forEach((s) => walk(s, () => count++));
  return count;
}

/** Programs that read a sensor keep running in a loop, like the generated MicroPython. */
export function usesSensors(stacks: BlockNode[]): boolean {
  let found = false;
  stacks.forEach((s) => walk(s, (n) => (found ||= SENSOR_BLOCKS.has(n.type))));
  return found;
}

const procName = (node: BlockNode) => String(node.extraState?.name ?? node.fields?.NAME ?? "");
const input = (node: BlockNode, name: string) => node.inputs?.[name]?.block ?? node.inputs?.[name]?.shadow;
const field = (node: BlockNode, name: string) => node.fields?.[name];
const varId = (node: BlockNode) => {
  const v = field(node, "VAR");
  return typeof v === "object" && v !== null ? String((v as { id?: unknown }).id ?? "") : String(v ?? "");
};
const toNum = (v: unknown) => (typeof v === "number" ? v : typeof v === "boolean" ? Number(v) : Number(v) || 0);

type Value = number | boolean;

/** The 25 LEDs of whatever is on the screen now, as "0"/"1" row by row (text the font cannot draw counts as dark). */
function ledBits(display: LedDisplay): string {
  if (display.kind === "leds") return String(display.value).padEnd(25, "0").slice(0, 25);
  const pattern = displayPattern(display);
  return pattern ? pattern.join("") : "0".repeat(25);
}

/** MakeCode's "plot bar graph": 15 steps that fill the screen from the bottom row up, from the middle out. */
function barGraph(value: number, high: number): string {
  const top = high > 0 ? high : 1023;
  const v = (Math.abs(value) * 15) / top;
  const bits = Array<string>(25).fill("0");
  let k = 0;
  for (let y = 4; y >= 0; y--) {
    for (let x = 0; x < 3; x++) {
      if (k <= v) {
        bits[y * 5 + 2 - x] = "1";
        bits[y * 5 + 2 + x] = "1";
      }
      k++;
    }
  }
  return bits.join("");
}

function evalValue(node: BlockNode | undefined, ctx: ExecContext): Value {
  if (!node) return 0;
  switch (node.type) {
    case "math_number": return toNum(field(node, "NUM"));
    case "logic_boolean": return field(node, "BOOL") === "TRUE";
    case "logic_negate": return !evalValue(input(node, "BOOL"), ctx);
    case "variables_get": return ctx.vars?.get(varId(node)) ?? 0;
    case "math_arithmetic": {
      const a = toNum(evalValue(input(node, "A"), ctx));
      const b = toNum(evalValue(input(node, "B"), ctx));
      switch (field(node, "OP")) {
        case "MINUS": return a - b;
        case "MULTIPLY": return a * b;
        case "DIVIDE": return b === 0 ? 0 : a / b;
        case "POWER": return Math.pow(a, b);
        default: return a + b;
      }
    }
    case "snaplab_read_light": return Math.round(ctx.inputs().light);
    case "snaplab_read_temp": return Math.round(ctx.inputs().temp * 10) / 10;
    case "snaplab_read_ultrasonic_cm":
    case "snaplab_module_ultrasonic_cm":
      return Math.round(ctx.inputs().distance * 10) / 10;
    case "snaplab_read_tilt_x": return Math.round(ctx.inputs().tiltX ?? 0);
    case "snaplab_read_compass_heading": return Math.round(ctx.inputs().heading ?? 0) % 360;
    case "snaplab_read_sound_level": return Math.round(ctx.inputs().sound ?? 0);
    case "snaplab_ml_label_is": return (ctx.inputs().mlLabel ?? "STILL") === String(field(node, "LABEL") ?? "STILL");
    case "snaplab_pir_detected": return Boolean(ctx.inputs().pir);
    case "snaplab_ir_blocked": return Boolean(ctx.inputs().irBlocked);
    case "snaplab_rocker_is": return (ctx.inputs().rocker ?? "NONE") === String(field(node, "DIR") ?? "LEFT");
    case "snaplab_module_button": return Boolean(ctx.inputs().moduleButton);
    case "snaplab_module_light": return Math.round(ctx.inputs().moduleLight ?? 0);
    case "snaplab_memory_get": return ctx.out.memory;
    // MakeCode-style blocks (the "Các dự án" lessons)
    case "snaplab_light_level": return Math.round(Math.max(0, Math.min(1000, ctx.inputs().light)) * 255 / 1000);
    case "snaplab_analog_read_pin": return Math.round(ctx.inputs().analog?.[String(field(node, "PIN") ?? "P0")] ?? 0);
    case "snaplab_pin_is_pressed": return Boolean(ctx.inputs().pinTouched?.[String(field(node, "PIN") ?? "P0")]);
    case "snaplab_logo_is_pressed": return Boolean(ctx.inputs().logoTouched);
    case "snaplab_button_is_pressed": {
      const down = ctx.inputs().buttonsDown ?? {};
      const btn = String(field(node, "BTN") ?? "A");
      return btn === "AB" ? Boolean(down.A && down.B) : Boolean(down[btn as "A" | "B"]);
    }
    case "snaplab_running_time": return Math.max(0, Math.round(ctx.now() - (ctx.startedAt ?? ctx.now())));
    case "snaplab_radio_received_number": return ctx.radio?.number ?? 0;
    case "math_modulo": {
      const b = toNum(evalValue(input(node, "DIVISOR"), ctx));
      return b === 0 ? 0 : toNum(evalValue(input(node, "DIVIDEND"), ctx)) % b;
    }
    case "snaplab_best_angle": return ctx.out.best.angle;
    case "snaplab_random_int": {
      const lo = Math.round(toNum(field(node, "MIN"))), hi = Math.round(toNum(field(node, "MAX")));
      const a = Math.min(lo, hi), z = Math.max(lo, hi);
      return a + Math.floor(Math.random() * (z - a + 1));
    }
    case "snaplab_ai_hand_gesture_is": return (ctx.inputs().gesture ?? "NONE") === String(field(node, "GESTURE") ?? "");
    case "snaplab_ai_speech_contains": {
      const word = String(field(node, "WORD") ?? "").trim().toLowerCase();
      return word !== "" && (ctx.inputs().speech ?? "").toLowerCase().includes(word);
    }
    case "logic_compare": {
      const a = toNum(evalValue(input(node, "A"), ctx));
      const b = toNum(evalValue(input(node, "B"), ctx));
      switch (field(node, "OP")) {
        case "EQ": return a === b;
        case "NEQ": return a !== b;
        case "LT": return a < b;
        case "LTE": return a <= b;
        case "GT": return a > b;
        case "GTE": return a >= b;
        default: return false;
      }
    }
    case "logic_operation": {
      const a = Boolean(evalValue(input(node, "A"), ctx));
      const b = Boolean(evalValue(input(node, "B"), ctx));
      return field(node, "OP") === "OR" ? a || b : a && b;
    }
    case "snaplab_map_value": {
      const x = toNum(evalValue(input(node, "VALUE"), ctx));
      const inMin = toNum(field(node, "IN_MIN")), inMax = toNum(field(node, "IN_MAX"));
      const outMin = toNum(field(node, "OUT_MIN")), outMax = toNum(field(node, "OUT_MAX"));
      if (inMax === inMin) return outMin;
      const y = ((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
      return Math.round(Math.max(Math.min(outMin, outMax), Math.min(Math.max(outMin, outMax), y)));
    }
    default: return 0;
  }
}

/** Yields the number of milliseconds to wait; the driver resumes the generator afterwards. */
function* execChain(first: BlockNode | undefined, ctx: ExecContext, guard: { ops: number; depth: number }): Generator<number, void> {
  for (let node = first; node; node = node.next?.block) {
    if (++guard.ops > MAX_OPS_BETWEEN_WAITS) throw new ProgramTooFastError();
    const out = ctx.out;
    switch (node.type) {
      case "snaplab_set_rgb":
        out.rgb = (field(node, "COLOR") as Outputs["rgb"]) ?? "OFF";
        ctx.changed();
        break;
      case "snaplab_wait_seconds":
        yield Math.max(0, Math.round(toNum(field(node, "SEC")) * 1000));
        guard.ops = 0;
        break;
      case "snaplab_wait_ms":
        yield Math.max(0, Math.round(toNum(field(node, "MS"))));
        guard.ops = 0;
        break;
      case "snaplab_show_number": {
        const n = Math.round(toNum(evalValue(input(node, "VALUE"), ctx)));
        out.lastNumber = n;
        if (!ctx.makecode) {
          out.display = { kind: "number", value: n };
          ctx.changed();
          break;
        }
        // On the board display.show(str(n)) shows the digits one after the other, like text.
        for (const digit of String(n)) {
          out.display = { kind: "text", value: digit };
          ctx.changed();
          yield 400;
          guard.ops = 0;
        }
        break;
      }
      case "variables_set":
        (ctx.vars ??= new Map<string, number>()).set(varId(node), toNum(evalValue(input(node, "VALUE"), ctx)));
        ctx.changed();
        break;
      case "math_change": {
        const vars = (ctx.vars ??= new Map<string, number>());
        vars.set(varId(node), (vars.get(varId(node)) ?? 0) + toNum(evalValue(input(node, "DELTA"), ctx)));
        ctx.changed();
        break;
      }
      case "snaplab_servo_write_pin":
        out.servo[String(field(node, "PIN") ?? "P0")] = Math.max(0, Math.min(180, toNum(evalValue(input(node, "ANGLE"), ctx))));
        ctx.changed();
        break;
      case "snaplab_servo_run_pin":
        out.servoSpeed[String(field(node, "PIN") ?? "P0")] = Math.max(-100, Math.min(100, toNum(evalValue(input(node, "SPEED"), ctx))));
        ctx.changed();
        break;
      case "snaplab_servo_stop_pin":
        out.servoSpeed[String(field(node, "PIN") ?? "P0")] = 0;
        ctx.changed();
        break;
      case "snaplab_digital_write_pin":
        out.pins[String(field(node, "PIN") ?? "P0")] = toNum(evalValue(input(node, "VALUE"), ctx)) ? 1 : 0;
        ctx.changed();
        break;
      case "snaplab_show_leds": {
        let bits = "";
        for (let i = 0; i < 25; i++) bits += field(node, `L${i}`) === true || field(node, `L${i}`) === "TRUE" ? "1" : "0";
        out.display = { kind: "leds", value: bits };
        ctx.changed();
        if (ctx.makecode) {
          yield MAKECODE_LEDS_PAUSE_MS;
          guard.ops = 0;
        }
        break;
      }
      case "snaplab_plot":
      case "snaplab_unplot": {
        const x = Math.round(toNum(evalValue(input(node, "X"), ctx)));
        const y = Math.round(toNum(evalValue(input(node, "Y"), ctx)));
        if (x < 0 || x > 4 || y < 0 || y > 4) break;
        const bits = [...ledBits(out.display)];
        bits[y * 5 + x] = node.type === "snaplab_plot" ? "1" : "0";
        out.display = { kind: "leds", value: bits.join("") };
        ctx.changed();
        break;
      }
      case "snaplab_plot_bar_graph":
        out.display = { kind: "leds", value: barGraph(toNum(evalValue(input(node, "VALUE"), ctx)), toNum(evalValue(input(node, "HIGH"), ctx))) };
        ctx.changed();
        break;
      case "snaplab_clear_screen":
        out.display = { kind: "leds", value: "0".repeat(25) };
        ctx.changed();
        break;
      case "snaplab_radio_set_group":
        out.radioGroup = Math.max(0, Math.min(255, Math.round(toNum(field(node, "GROUP")))));
        ctx.changed();
        break;
      case "snaplab_radio_send_number":
        ctx.send?.({ group: out.radioGroup, kind: "number", value: toNum(evalValue(input(node, "VALUE"), ctx)) });
        break;
      case "snaplab_radio_send_string":
        ctx.send?.({ group: out.radioGroup, kind: "string", value: String(field(node, "TEXT") ?? "") });
        break;
      case "snaplab_on_start":
        yield* execChain(input(node, "DO"), ctx, guard);
        break;
      case "snaplab_show_icon":
        out.display = { kind: "icon", value: String(field(node, "ICON") ?? "HAPPY") };
        ctx.changed();
        if (ctx.makecode) {
          yield MAKECODE_ICON_PAUSE_MS;
          guard.ops = 0;
        }
        break;
      case "snaplab_show_text": {
        // Like display.show("text") on the board: one letter at a time, 400 ms each
        const text = toLedText(String(field(node, "TEXT") ?? ""));
        if (text === "") {
          out.display = { kind: "text", value: "" };
          ctx.changed();
        }
        for (const letter of text) {
          out.display = { kind: "text", value: letter };
          ctx.changed();
          yield 400;
          guard.ops = 0;
        }
        break;
      }
      case "snaplab_show_shifted_letter": {
        const base = String(field(node, "LETTER") ?? "A").charCodeAt(0) - 65;
        const shift = Math.trunc(toNum(evalValue(input(node, "SHIFT"), ctx)));
        out.display = { kind: "text", value: String.fromCharCode(65 + ((((base + shift) % 26) + 26) % 26)) };
        ctx.changed();
        break;
      }
      case "snaplab_servo360":
        out.servo[String(field(node, "PIN") ?? "P1")] = Math.max(0, Math.min(360, toNum(evalValue(input(node, "ANGLE"), ctx))));
        ctx.changed();
        break;
      case "snaplab_module_rgb":
        out.moduleRgb = String(field(node, "COLOR") ?? "OFF");
        ctx.changed();
        break;
      case "snaplab_tube_show":
        out.tube = Math.max(0, Math.min(9999, Math.trunc(toNum(evalValue(input(node, "VALUE"), ctx)))));
        ctx.changed();
        break;
      case "snaplab_memory_set":
        out.memory = toNum(evalValue(input(node, "VALUE"), ctx));
        ctx.changed();
        break;
      case "snaplab_memory_add":
        out.memory += toNum(evalValue(input(node, "VALUE"), ctx));
        ctx.changed();
        break;
      case "snaplab_keep_brightest": {
        const light = toNum(evalValue(input(node, "LIGHT"), ctx));
        const angle = toNum(evalValue(input(node, "ANGLE"), ctx));
        if (light > out.best.light) out.best = { light, angle };
        ctx.changed();
        break;
      }
      case "snaplab_calibrate_compass":
        out.compassCalibrated = true;
        ctx.changed();
        break;
      case "snaplab_on_shake":
        if (ctx.inputs().shake) yield* execChain(input(node, "DO"), ctx, guard);
        break;
      case "snaplab_on_logo_touched":
        if (ctx.inputs().logoTouched) yield* execChain(input(node, "DO"), ctx, guard);
        break;
      case "snaplab_play_beep":
        out.beepUntil = ctx.now() + BEEP_MS;
        out.beepCount++;
        ctx.changed();
        break;
      case "snaplab_play_tone_hz":
        out.toneHz = Math.max(20, toNum(evalValue(input(node, "FREQ"), ctx)));
        ctx.changed();
        break;
      case "snaplab_set_servo_angle":
        out.servo[String(field(node, "PORT") ?? "SERVO-1")] = Math.max(0, Math.min(180, toNum(evalValue(input(node, "ANGLE"), ctx))));
        ctx.changed();
        break;
      case "snaplab_wom_servo":
        // Same 0-180 degree scale as the Super:bit servo, so the simulations read "SERVO-1" / "SERVO-2" for both kits.
        out.servo[String(field(node, "PIN") ?? "P1") === "P2" ? "SERVO-2" : "SERVO-1"] = Math.max(0, Math.min(180, toNum(evalValue(input(node, "ANGLE"), ctx))));
        ctx.changed();
        break;
      case "snaplab_display_dashboard_value": {
        const v = evalValue(input(node, "VALUE"), ctx);
        out.dashboard[String(field(node, "LABEL") ?? "")] = typeof v === "boolean" ? Number(v) : v;
        ctx.changed();
        break;
      }
      case "snaplab_set_dc_motor_speed":
        out.motor[String(field(node, "PORT") ?? "MOTOR-A")] = Math.max(-100, Math.min(100, toNum(evalValue(input(node, "SPEED"), ctx))));
        ctx.changed();
        break;
      case "snaplab_drive_motors": {
        const [left, right] = DRIVE_WHEELS[String(field(node, "DIR") ?? "STOP")] ?? DRIVE_WHEELS.STOP;
        out.motor["MOTOR-A"] = left;
        out.motor["MOTOR-B"] = right;
        ctx.changed();
        break;
      }
      case "procedures_callnoreturn": {
        if (guard.depth >= MAX_CALL_DEPTH) throw new ProgramTooFastError();
        guard.depth++;
        try {
          yield* execChain(ctx.procs?.get(procName(node)), ctx, guard);
        } finally {
          guard.depth--;
        }
        break;
      }
      case "controls_for": {
        const vars = (ctx.vars ??= new Map<string, number>());
        const id = varId(node);
        const from = toNum(evalValue(input(node, "FROM"), ctx));
        const to = toNum(evalValue(input(node, "TO"), ctx));
        const by = Math.abs(toNum(evalValue(input(node, "BY"), ctx))) || 1;
        const dir = from <= to ? 1 : -1;
        for (let v = from, n = 0; dir > 0 ? v <= to : v >= to; v += dir * by) {
          if (++n > 1000) throw new ProgramTooFastError();
          vars.set(id, v);
          yield* execChain(input(node, "DO"), ctx, guard);
          yield 0;
          guard.ops = 0;
        }
        break;
      }
      case "snaplab_forever": {
        // Stops only when the student presses Dừng. The pause keeps the page responsive.
        for (;;) {
          yield* execChain(input(node, "DO"), ctx, guard);
          yield 20;
          guard.ops = 0;
        }
      }
      case "controls_repeat_ext": {
        const times = Math.min(1000, Math.max(0, Math.floor(toNum(evalValue(input(node, "TIMES"), ctx)))));
        for (let i = 0; i < times; i++) {
          yield* execChain(input(node, "DO"), ctx, guard);
          yield 0;
          guard.ops = 0;
        }
        break;
      }
      case "controls_whileUntil": {
        const until = field(node, "MODE") === "UNTIL";
        while (Boolean(evalValue(input(node, "BOOL"), ctx)) !== until) {
          yield* execChain(input(node, "DO"), ctx, guard);
          yield 0;
          guard.ops = 0;
        }
        break;
      }
      case "controls_if": {
        let branch = 0;
        let ran = false;
        while (input(node, `IF${branch}`)) {
          if (Boolean(evalValue(input(node, `IF${branch}`), ctx))) {
            yield* execChain(input(node, `DO${branch}`), ctx, guard);
            ran = true;
            break;
          }
          branch++;
        }
        if (!ran && input(node, "ELSE")) yield* execChain(input(node, "ELSE"), ctx, guard);
        break;
      }
      default:
        break;
    }
  }
}

function collectProcedures(stacks: BlockNode[]): Map<string, BlockNode | undefined> {
  const procs = new Map<string, BlockNode | undefined>();
  for (const s of stacks) if (s.type === "procedures_defnoreturn") procs.set(procName(s), input(s, "STACK"));
  return procs;
}

/**
 * Things that start a handler. The simulation fires them; the handler runs next to the main program.
 * "gesture" / "logo" also run the older "Khi lắc" / "Khi chạm logo" blocks, but only in the MakeCode-style runtime:
 * elsewhere those blocks are checked inside the main loop instead.
 */
export type EventKind = "gamepad" | "button" | "pin" | "gesture" | "logo" | "radio-number" | "radio-string" | "ml";
const EVENT_BLOCK: Record<EventKind, { type: string; field: string | null; legacy?: string }> = {
  gamepad: { type: "snaplab_on_gamepad_key", field: "KEY" },
  button: { type: "snaplab_on_button_pressed", field: "BTN" },
  pin: { type: "snaplab_on_pin_pressed", field: "PIN" },
  gesture: { type: "snaplab_on_gesture", field: "GESTURE", legacy: "snaplab_on_shake" },
  logo: { type: "snaplab_on_logo_pressed", field: null, legacy: "snaplab_on_logo_touched" },
  "radio-number": { type: "snaplab_on_radio_number", field: null },
  "radio-string": { type: "snaplab_on_radio_string", field: null },
  ml: { type: "snaplab_on_ml_start", field: "ACTION" },
};

/** Hat blocks: a stack that starts with one of these only runs when its event happens (or once, for "on start"). */
const HATS = new Set(["snaplab_on_start", "snaplab_on_pin_pressed", "snaplab_on_gesture", "snaplab_on_logo_pressed", "snaplab_on_radio_number", "snaplab_on_radio_string", "snaplab_on_ml_start"]);
const LEGACY_POLLED = new Set(["snaplab_on_shake", "snaplab_on_logo_touched"]);

const contains = (node: BlockNode, type: string) => {
  let found = false;
  walk(node, (n) => (found ||= n.type === type));
  return found;
};

/**
 * Programs written the MakeCode way (hat blocks, or several "forever" loops, or a "forever" next to "when shaken")
 * run like MakeCode: "on start" first, then every forever loop side by side, with events handled in between.
 * Older lessons keep their simple top-to-bottom loop.
 */
export function usesEventRuntime(stacks: BlockNode[]): boolean {
  if (stacks.some((s) => HATS.has(s.type))) return true;
  const loops = stacks.filter((s) => contains(s, "snaplab_forever")).length;
  return loops >= 2 || (loops >= 1 && stacks.some((s) => LEGACY_POLLED.has(s.type)));
}

const handles = (s: BlockNode, kind: EventKind, key: string, eventRuntime: boolean) => {
  const spec = EVENT_BLOCK[kind];
  if (s.type === spec.type) {
    if (spec.field === null) return true;
    const value = String(field(s, spec.field) ?? "");
    // "A+B" is its own button in MakeCode; a press of both does not also fire A or B.
    return value === key;
  }
  if (eventRuntime && spec.legacy === s.type) return kind === "logo" || key === "SHAKE";
  return false;
};

/** True when the program has a handler for this event ("A", "P0", "SHAKE", ...). */
export const hasEventHandler = (stacks: BlockNode[], kind: EventKind, key: string) =>
  stacks.some((s) => handles(s, kind, key, usesEventRuntime(stacks)));

/** Runs the handlers for one event, once. Function definitions are available to them. */
export function* executeEvent(stacks: BlockNode[], kind: EventKind, key: string, ctx: ExecContext): Generator<number, void> {
  ctx.procs = collectProcedures(stacks);
  const eventRuntime = usesEventRuntime(stacks);
  ctx.makecode = eventRuntime;
  const guard = { ops: 0, depth: 0 };
  for (const s of stacks) {
    if (handles(s, kind, key, eventRuntime)) yield* execChain(input(s, "DO"), ctx, guard);
  }
}

/** MakeCode order: every "on start" stack to the end, then all forever loops taking turns at each pause. */
function* runEventRuntime(stacks: BlockNode[], ctx: ExecContext): Generator<number, void> {
  const runnable = stacks.filter((s) => s.type === "snaplab_on_start" || (!HATS.has(s.type) && !LEGACY_POLLED.has(s.type) && s.type !== "procedures_defnoreturn" && !EVENT_TYPES.has(s.type)));
  const looping = (s: BlockNode) => contains(s, "snaplab_forever");
  for (const s of runnable.filter((s) => !looping(s))) yield* execChain(s, ctx, { ops: 0, depth: 0 });

  type Fiber = { gen: Generator<number, void>; wake: number; turn: number };
  let turn = 0;
  const fibers: Fiber[] = runnable.filter(looping).map((s) => ({ gen: execChain(s, ctx, { ops: 0, depth: 0 }), wake: 0, turn: turn++ }));
  let now = 0;
  while (fibers.length > 0) {
    fibers.sort((a, b) => a.wake - b.wake || a.turn - b.turn);
    const fiber = fibers[0];
    // Always hand control back, even for a 0 ms wait: a loop like "while button A is pressed" without a pause must
    // still let the page read the button again (and must not freeze it).
    yield Math.max(0, fiber.wake - now);
    now = Math.max(now, fiber.wake);
    const r = fiber.gen.next();
    if (r.done) fibers.shift();
    else {
      fiber.wake = now + Math.max(0, r.value);
      fiber.turn = turn++;
    }
  }
}

/** Every block type that starts a handler instead of running from the top. */
const EVENT_TYPES = new Set(Object.values(EVENT_BLOCK).map((e) => e.type));

export function* execute(stacks: BlockNode[], ctx: ExecContext): Generator<number, void> {
  ctx.procs = collectProcedures(stacks);
  if (usesEventRuntime(stacks)) {
    ctx.makecode = true;
    yield* runEventRuntime(stacks, ctx);
    return;
  }
  const guard = { ops: 0, depth: 0 };
  if (usesSensors(stacks)) {
    for (;;) {
      for (const stack of stacks) yield* execChain(stack, ctx, guard);
      yield 50;
      guard.ops = 0;
    }
  }
  for (const stack of stacks) yield* execChain(stack, ctx, guard);
}

// --- Demo programs: shown when the student has not built anything yet ---------------------------------

const b = (type: string, fields: Record<string, unknown> = {}, inputs?: BlockNode["inputs"]): BlockNode => ({ type, fields, inputs });
const chain = (...nodes: BlockNode[]): BlockNode => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = { block: nodes[i + 1] };
  return nodes[0];
};
/** A sample program; with no blocks it is an empty workspace (a sim whose demo does nothing). */
export const demoProgram = (...nodes: BlockNode[]): SerializedWorkspace => ({ blocks: { blocks: nodes.length ? [chain(...nodes)] : [] } });
export const blocks = { b };
