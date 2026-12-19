import * as Blockly from "blockly";
import { Order, pythonGenerator } from "blockly/python";
import type { BlocklySummary } from "@/lib/lesson";
import { BOARD_LABEL, buildPrelude, LOOP_TRIGGERS, UNSUPPORTED, type Board } from "./helpers";

const MARKER = "# __SNAPLAB_BODY__";
let generatorReady = false;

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
  f.snaplab_show_icon = (b) => `show_icon(${str(b, "ICON")})\n`;
  f.snaplab_show_text = (b) => `show_text(${str(b, "TEXT")})\n`;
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
  f.snaplab_on_shake = (b, g) => `if was_shaken():\n${body(b, g)}`;
  f.snaplab_on_logo_touched = (b, g) => `if logo_touched():\n${body(b, g)}`;
  f.snaplab_read_tilt_x = () => ["read_tilt_x()", Order.FUNCTION_CALL];
  f.snaplab_read_compass_heading = () => ["read_heading()", Order.FUNCTION_CALL];
  f.snaplab_read_sound_level = () => ["read_sound()", Order.FUNCTION_CALL];
  f.snaplab_random_int = (b) => [`random_int(${num(b, "MIN")}, ${num(b, "MAX")})`, Order.FUNCTION_CALL];
  f.snaplab_forever = (b, g) => `while True:
${body(b, g)}${g.INDENT}wait_ms(20)
`;
  f.snaplab_on_button_pressed = (b, g) => `if button_pressed(${str(b, "BTN")}):\n${body(b, g)}`;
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

  // Let us split user-defined functions (emitted first) from the main program.
  const originalFinish = pythonGenerator.finish.bind(pythonGenerator);
  pythonGenerator.finish = (code: string) => originalFinish(`${MARKER}\n${code}`);
}

const indent = (text: string) =>
  text.split("\n").map((line) => (line ? `    ${line}` : line)).join("\n");

export interface GeneratedProgram {
  code: string;
  /** Labels of blocks in use that the chosen board cannot run yet. */
  unsupported: string[];
}

/** Turns the workspace into a complete MicroPython program for the chosen board. */
export function generateMicroPython(workspace: Blockly.Workspace, lessonTitle: string, board: Board = "v2"): GeneratedProgram {
  setupGenerator();
  const types = new Set(workspace.getAllBlocks(false).map((b) => b.type));
  const helpers = buildPrelude(board, types);

  const raw = pythonGenerator.workspaceToCode(workspace);
  const at = raw.indexOf(MARKER);
  const defs = at >= 0 ? raw.slice(0, at).trim() : "";
  const main = (at >= 0 ? raw.slice(at + MARKER.length) : raw).trim();

  // A "lặp mãi mãi" block is already the loop: wrapping it again would only hide the student's own structure.
  const looping = [...types].some((t) => LOOP_TRIGGERS.has(t)) && !types.has("snaplab_forever");
  const program = main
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
