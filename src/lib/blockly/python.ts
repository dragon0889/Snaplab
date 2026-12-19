import * as Blockly from "blockly";
import { Order, pythonGenerator } from "blockly/python";
import type { BlocklySummary } from "@/lib/lesson";
import { toLedText } from "@/lib/microbit/led-patterns";
import { BOARD_LABEL, buildPrelude, LOOP_TRIGGERS, UNSUPPORTED, type Board } from "./helpers";

const MARKER = "# __SNAPLAB_BODY__";
let generatorReady = false;
/** Set for each generation: true when the program runs the MakeCode way (see `needsEventRuntime`). */
let eventMode = false;
let uid = 0;
/** Handler and forever functions of the current generation, written before the main program. */
let handlerDefs: string[] = [];
const globalsOf = (b: Blockly.Block, g: typeof pythonGenerator) => {
  const vars = b.workspace.getVariableMap().getAllVariables().map((v) => g.getVariableName(v.getId()));
  return vars.length ? `${g.INDENT}global ${vars.join(", ")}\n` : "";
};

const PIN_OBJ: Record<string, string> = { P0: "pin0", P1: "pin1", P2: "pin2" };
const pinOf = (block: Blockly.Block) => PIN_OBJ[String(block.getFieldValue("PIN"))] ?? "pin0";
/** MakeCode gesture names → MicroPython's accelerometer gesture names. */
const GESTURE_NAME: Record<string, string> = {
  SHAKE: "shake", LOGO_UP: "up", LOGO_DOWN: "down", TILT_LEFT: "left", TILT_RIGHT: "right", SCREEN_UP: "face up", SCREEN_DOWN: "face down",
};
/** Hat blocks: their stack waits for an event (or runs once at the start). */
const HAT_BLOCKS = new Set(["snaplab_on_start", "snaplab_on_pin_pressed", "snaplab_on_gesture", "snaplab_on_logo_pressed", "snaplab_on_radio_number", "snaplab_on_radio_string", "snaplab_on_ml_start"]);
const LEGACY_EVENTS = new Set(["snaplab_on_button_pressed", "snaplab_on_shake", "snaplab_on_logo_touched", "snaplab_on_gamepad_key"]);

const dedent = (code: string) => code.split("\n").map((line) => line.replace(/^ {4}/, "")).join("\n");

const num = (block: Blockly.Block, field: string) => Number(block.getFieldValue(field)) || 0;
const str = (block: Blockly.Block, field: string) => JSON.stringify(String(block.getFieldValue(field) ?? ""));
const val = (g: typeof pythonGenerator, block: Blockly.Block, name: string, order: Order, fallback = "0") =>
  g.valueToCode(block, name, order) || fallback;

function setupGenerator() {
  if (generatorReady) return;
  generatorReady = true;
  pythonGenerator.INDENT = "    ";
  const f = pythonGenerator.forBlock;

  f.snaplab_set_rgb = (b) => `set_rgb(${str(b, "COLOR")})\n`;
  f.snaplab_wait_seconds = (b) => `wait_ms(${Math.round(num(b, "SEC") * 1000)})\n`;
  f.snaplab_wait_ms = (b) => `wait_ms(${Math.round(num(b, "MS"))})\n`;
  f.snaplab_play_beep = () => "beep()\n";
  f.snaplab_play_tone_hz = (b, g) => `play_tone(${val(g, b, "FREQ", Order.NONE, "440")})\n`;
  f.snaplab_set_servo_angle = (b, g) =>
    `set_servo(${str(b, "PORT")}, ${val(g, b, "ANGLE", Order.NONE)})\n`;
  f.snaplab_set_dc_motor_speed = (b, g) =>
    `set_motor(${str(b, "PORT")}, ${val(g, b, "SPEED", Order.NONE)})\n`;
  f.snaplab_drive_motors = (b) => `drive(${str(b, "DIR")})\n`;
  f.snaplab_display_dashboard_value = (b, g) =>
    `show_value(${str(b, "LABEL")}, ${val(g, b, "VALUE", Order.NONE)})\n`;

  const body = (b: Blockly.Block, g: typeof pythonGenerator) => g.statementToCode(b, "DO") || `${g.INDENT}pass\n`;
  f.snaplab_show_number = (b, g) => `show_number(${val(g, b, "VALUE", Order.NONE, "0")})\n`;
  // In a MakeCode-style program the picture stays up for a moment, as MakeCode's own blocks do.
  f.snaplab_show_icon = (b) => `show_icon(${str(b, "ICON")})\n${eventMode ? "wait_ms(600)\n" : ""}`;
  f.snaplab_show_text = (b) => `show_text(${JSON.stringify(toLedText(String(b.getFieldValue("TEXT") ?? "")))})\n`;
  f.snaplab_show_shifted_letter = (b, g) => `show_shifted_letter(${str(b, "LETTER")}, ${val(g, b, "SHIFT", Order.NONE, "3")})\n`;
  f.snaplab_ml_label_is = (b) => [`ml_label_is(${str(b, "LABEL")})`, Order.FUNCTION_CALL];
  f.snaplab_calibrate_compass = () => "calibrate_compass()\n";
  f.snaplab_wom_servo = (b, g) => `wom_servo(${str(b, "PIN")}, ${val(g, b, "ANGLE", Order.NONE, "90")})\n`;
  f.snaplab_module_ultrasonic_cm = () => ["read_module_distance_cm()", Order.FUNCTION_CALL];
  f.snaplab_servo360 = (b, g) => `servo360(${str(b, "PIN")}, ${val(g, b, "ANGLE", Order.NONE, "180")})\n`;
  f.snaplab_module_rgb = (b) => `module_rgb(${str(b, "COLOR")})\n`;
  f.snaplab_tube_show = (b, g) => `tube_show(${val(g, b, "VALUE", Order.NONE)})\n`;
  f.snaplab_memory_set = (b, g) => `memory_set(${val(g, b, "VALUE", Order.NONE)})\n`;
  f.snaplab_memory_add = (b, g) => `memory_add(${val(g, b, "VALUE", Order.NONE, "1")})\n`;
  f.snaplab_keep_brightest = (b, g) => `keep_brightest(${val(g, b, "LIGHT", Order.NONE)}, ${val(g, b, "ANGLE", Order.NONE)})\n`;
  f.snaplab_pir_detected = () => ["pir_detected()", Order.FUNCTION_CALL];
  f.snaplab_ir_blocked = () => ["ir_blocked()", Order.FUNCTION_CALL];
  f.snaplab_rocker_is = (b) => [`rocker_is(${str(b, "DIR")})`, Order.FUNCTION_CALL];
  f.snaplab_module_button = () => ["module_button_pressed()", Order.FUNCTION_CALL];
  f.snaplab_module_light = () => ["read_module_light()", Order.FUNCTION_CALL];
  f.snaplab_memory_get = () => ["memory_get()", Order.FUNCTION_CALL];
  f.snaplab_best_angle = () => ["best_angle()", Order.FUNCTION_CALL];
  f.snaplab_read_tilt_x = () => ["read_tilt_x()", Order.FUNCTION_CALL];
  f.snaplab_read_compass_heading = () => ["read_heading()", Order.FUNCTION_CALL];
  f.snaplab_read_sound_level = () => ["read_sound()", Order.FUNCTION_CALL];
  f.snaplab_random_int = (b) => [`random_int(${num(b, "MIN")}, ${num(b, "MAX")})`, Order.FUNCTION_CALL];
  f.snaplab_on_gamepad_key = (b, g) => `if gamepad_pressed("${b.getFieldValue("KEY")}"):\n${body(b, g)}`;

  f.snaplab_read_light = () => ["read_light()", Order.FUNCTION_CALL];
  f.snaplab_read_temp = () => ["read_temp()", Order.FUNCTION_CALL];
  f.snaplab_read_ultrasonic_cm = () => ["read_distance_cm()", Order.FUNCTION_CALL];
  f.snaplab_map_value = (b, g) => [
    `map_value(${val(g, b, "VALUE", Order.NONE)}, ${num(b, "IN_MIN")}, ${num(b, "IN_MAX")}, ${num(b, "OUT_MIN")}, ${num(b, "OUT_MAX")})`,
    Order.FUNCTION_CALL,
  ];
  f.snaplab_ai_hand_gesture_is = (b) => [`gesture_is("${b.getFieldValue("GESTURE")}")`, Order.FUNCTION_CALL];
  // Lower-cased here because MicroPython's lower() leaves letters such as "Đ" alone.
  f.snaplab_ai_speech_contains = (b) => [
    `speech_has(${JSON.stringify(String(b.getFieldValue("WORD")).normalize("NFC").trim().toLowerCase())})`,
    Order.FUNCTION_CALL,
  ];

  // ---- MakeCode-style blocks ----
  f.snaplab_light_level = () => ["display.read_light_level()", Order.FUNCTION_CALL];
  f.snaplab_analog_read_pin = (b) => [`${pinOf(b)}.read_analog()`, Order.FUNCTION_CALL];
  f.snaplab_pin_is_pressed = (b) => [`${pinOf(b)}.is_touched()`, Order.FUNCTION_CALL];
  f.snaplab_logo_is_pressed = () => ["pin_logo.is_touched()", Order.FUNCTION_CALL];
  f.snaplab_button_is_pressed = (b) => {
    const btn = String(b.getFieldValue("BTN"));
    if (btn === "AB") return ["(button_a.is_pressed() and button_b.is_pressed())", Order.ATOMIC];
    return [`button_${btn === "B" ? "b" : "a"}.is_pressed()`, Order.FUNCTION_CALL];
  };
  f.snaplab_running_time = () => ["running_time()", Order.FUNCTION_CALL];
  f.snaplab_radio_received_number = () => ["_rx_number", Order.ATOMIC];
  f.snaplab_servo_write_pin = (b, g) => `servo_write(${pinOf(b)}, ${val(g, b, "ANGLE", Order.NONE, "90")})\n`;
  f.snaplab_servo_run_pin = (b, g) => `servo_run(${pinOf(b)}, ${val(g, b, "SPEED", Order.NONE, "100")})\n`;
  f.snaplab_servo_stop_pin = (b) => `servo_stop(${pinOf(b)})\n`;
  f.snaplab_digital_write_pin = (b, g) => `${pinOf(b)}.write_digital(1 if ${val(g, b, "VALUE", Order.CONDITIONAL, "0")} else 0)\n`;
  f.snaplab_show_leds = (b) => {
    const rows = [0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => (b.getFieldValue(`L${r * 5 + c}`) === "TRUE" ? "9" : "0")).join(""));
    return `display.show(Image("${rows.join(":")}"))\n${eventMode ? "wait_ms(400)\n" : ""}`;
  };
  f.snaplab_plot = (b, g) => `display.set_pixel(int(${val(g, b, "X", Order.NONE)}), int(${val(g, b, "Y", Order.NONE)}), 9)\n`;
  f.snaplab_unplot = (b, g) => `display.set_pixel(int(${val(g, b, "X", Order.NONE)}), int(${val(g, b, "Y", Order.NONE)}), 0)\n`;
  f.snaplab_plot_bar_graph = (b, g) => `plot_bar_graph(${val(g, b, "VALUE", Order.NONE)}, ${val(g, b, "HIGH", Order.NONE, "1023")})\n`;
  f.snaplab_clear_screen = () => "display.clear()\n";
  f.snaplab_radio_set_group = (b) => `radio.config(group=${Math.max(0, Math.min(255, Math.round(num(b, "GROUP"))))})\n`;
  f.snaplab_radio_send_number = (b, g) => `radio_send_number(${val(g, b, "VALUE", Order.NONE)})\n`;
  f.snaplab_radio_send_string = (b) => `radio_send_string(${str(b, "TEXT")})\n`;
  // MicroPython has no "numbers" module, so Blockly's own "change by" (isinstance(x, Number)) would not run.
  f.math_change = (b, g) => {
    const name = g.getVariableName(String(b.getFieldValue("VAR")));
    return `${name} += ${val(g, b, "DELTA", Order.ADDITIVE, "1")}\n`;
  };

  /** A handler becomes a function, registered under its event key; it sees the program's variables as globals. */
  const handler = (b: Blockly.Block, g: typeof pythonGenerator, key: string) => {
    const name = `_on_${++uid}`;
    handlerDefs.push(`def ${name}():\n${globalsOf(b, g)}${body(b, g)}`);
    return `_on(${JSON.stringify(key)}, ${name})\n`;
  };
  f.snaplab_on_start = (b, g) => dedent(g.statementToCode(b, "DO"));
  f.snaplab_on_pin_pressed = (b, g) => handler(b, g, `pin:${b.getFieldValue("PIN")}`);
  f.snaplab_on_gesture = (b, g) => handler(b, g, `gesture:${GESTURE_NAME[String(b.getFieldValue("GESTURE"))] ?? "shake"}`);
  f.snaplab_on_logo_pressed = (b, g) => handler(b, g, "logo");
  f.snaplab_on_radio_number = (b, g) => handler(b, g, "radio:n");
  f.snaplab_on_radio_string = (b, g) => handler(b, g, "radio:s");
  f.snaplab_on_ml_start = (b, g) => handler(b, g, `ml:${b.getFieldValue("ACTION")}`);
  // The older event blocks become handlers too when the program is a MakeCode-style one and they stand on their own;
  // placed inside a loop they stay a plain check, as before.
  const asHandler = (b: Blockly.Block) => eventMode && !b.getParent();
  f.snaplab_on_shake = (b, g) => (asHandler(b) ? handler(b, g, "gesture:shake") : `if was_shaken():\n${body(b, g)}`);
  f.snaplab_on_logo_touched = (b, g) => (asHandler(b) ? handler(b, g, "logo") : `if logo_touched():\n${body(b, g)}`);
  f.snaplab_on_button_pressed = (b, g) =>
    asHandler(b) ? handler(b, g, `btn:${b.getFieldValue("BTN")}`) : `if button_pressed(${str(b, "BTN")}):\n${body(b, g)}`;
  f.snaplab_forever = (b, g) => {
    if (!eventMode) return `while True:\n${body(b, g)}${g.INDENT}wait_ms(20)\n`;
    const name = `_forever_${++uid}`;
    handlerDefs.push(`def ${name}():\n${globalsOf(b, g)}${body(b, g)}`);
    return `_forevers.append(${name})\n`;
  };

  // Let us split user-defined functions (emitted first) from the main program.
  const originalFinish = pythonGenerator.finish.bind(pythonGenerator);
  pythonGenerator.finish = (code: string) => originalFinish(`${MARKER}\n${code}`);
}

const indent = (text: string) =>
  text.split("\n").map((line) => (line ? `    ${line}` : line)).join("\n");

/**
 * MakeCode-style programs (hat blocks, several forever loops, or a forever loop next to an event block) need the
 * event runtime: otherwise "when button A is pressed" would only be checked once, before the forever loop starts.
 */
export function needsEventRuntime(topTypes: string[]): boolean {
  if (topTypes.some((t) => HAT_BLOCKS.has(t))) return true;
  const loops = topTypes.filter((t) => t === "forever-stack").length;
  return loops >= 2 || (loops >= 1 && topTypes.some((t) => LEGACY_EVENTS.has(t)));
}

export interface GeneratedProgram {
  code: string;
  /** Labels of blocks in use that the chosen board cannot run yet. */
  unsupported: string[];
}

/** Turns the workspace into a complete MicroPython program for the chosen board. */
export function generateMicroPython(workspace: Blockly.Workspace, lessonTitle: string, board: Board = "v2"): GeneratedProgram {
  setupGenerator();
  const types = new Set(workspace.getAllBlocks(false).map((b) => b.type));
  const topTypes = workspace.getTopBlocks(true).map((b) =>
    b.type === "snaplab_forever" || b.getDescendants(false).some((d) => d.type === "snaplab_forever") ? "forever-stack" : b.type);
  eventMode = needsEventRuntime(topTypes);
  uid = 0;
  handlerDefs = [];
  const helpers = buildPrelude(board, eventMode ? [...types, "snaplab_on_start"] : types);

  const raw = pythonGenerator.workspaceToCode(workspace);
  const at = raw.indexOf(MARKER);
  // MakeCode variables start at 0, not None (Blockly's default), so "change by 1" works straight away.
  const blocklyDefs = (at >= 0 ? raw.slice(0, at).trim() : "").replace(/^(\w+) = None$/gm, "$1 = 0");
  const defs = [blocklyDefs, ...handlerDefs.map((d) => d.trimEnd())].filter(Boolean).join("\n\n\n");
  const main = (at >= 0 ? raw.slice(at + MARKER.length) : raw).trim();

  // A "lặp mãi mãi" block is already the loop: wrapping it again would only hide the student's own structure.
  const looping = [...types].some((t) => LOOP_TRIGGERS.has(t)) && !types.has("snaplab_forever");
  const program = eventMode
    ? `${main ? `${main}\n` : ""}_run_forever()`
    : main
      ? looping
        ? `while True:\n${indent(main)}\n    wait_ms(50)`
        : main
      : "# Con hãy kéo thả khối lệnh để tạo chương trình nhé!";

  const boardName = BOARD_LABEL[board];
  return {
    code: `# SnapLab - ${lessonTitle} (MicroPython, ${boardName})\n${helpers}\n\n${defs ? `${defs}\n\n` : ""}${program}\n`,
    unsupported: [...types].filter((t) => UNSUPPORTED[board].has(t)),
  };
}

/** Structured, answer-free description of the student's blocks for the tutor. */
export function analyzeWorkspace(workspace: Blockly.Workspace): BlocklySummary {
  const blocks = workspace.getAllBlocks(false);
  const types: Record<string, number> = {};
  const params: BlocklySummary["params"] = [];
  for (const block of blocks) {
    types[block.type] = (types[block.type] ?? 0) + 1;
    for (const input of block.inputList) {
      for (const field of input.fieldRow) {
        const name = field.name;
        if (!name || params.length >= 40) continue;
        const value = field.getValue();
        if (typeof value === "number" || typeof value === "string") {
          params.push({ type: block.type, field: name, value });
        }
      }
    }
  }
  return { blockCount: blocks.length, types, params };
}
