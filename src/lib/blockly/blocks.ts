import * as Blockly from "blockly";
import "blockly/blocks";
import * as Vi from "blockly/msg/vi";

type BlockJson = Record<string, unknown>;

const numShadow = (value: number) => ({ shadow: { type: "math_number", fields: { NUM: value } } });

const dropdown = (name: string, options: [string, string][]) => ({ type: "field_dropdown", name, options });

/** Vietnamese definitions for every custom block the curriculum can reference. */
const CUSTOM_BLOCKS: Record<string, { json: BlockJson; label: string; toolbox?: Record<string, unknown> }> = {
  snaplab_set_rgb: {
    label: "Đặt đèn tín hiệu",
    json: {
      message0: "Đặt đèn tín hiệu %1",
      args0: [dropdown("COLOR", [["Đỏ ✕ (dừng)", "RED"], ["Xanh ↑ (đi)", "GREEN"], ["Vàng ◇ (chậm lại)", "YELLOW"], ["Tắt", "OFF"]])],
      previousStatement: null, nextStatement: null, colour: 20,
    },
  },
  snaplab_forever: {
    label: "Lặp mãi mãi",
    json: {
      message0: "lặp mãi mãi",
      message1: "thực hiện %1",
      args1: [{ type: "input_statement", name: "DO" }],
      previousStatement: null, colour: 120,
    },
  },
  snaplab_wait_seconds: {
    label: "Chờ (giây)",
    json: {
      message0: "Chờ %1 giây",
      args0: [{ type: "field_number", name: "SEC", value: 1, min: 0, max: 60, precision: 0.1 }],
      previousStatement: null, nextStatement: null, colour: 290,
    },
  },
  snaplab_wait_ms: {
    label: "Chờ (mili giây)",
    json: {
      message0: "Chờ %1 mili giây",
      args0: [{ type: "field_number", name: "MS", value: 200, min: 0, max: 10000, precision: 1 }],
      previousStatement: null, nextStatement: null, colour: 290,
    },
  },
  snaplab_play_beep: {
    label: "Phát tiếng bíp",
    json: { message0: "Phát tiếng bíp", previousStatement: null, nextStatement: null, colour: 160 },
  },
  snaplab_play_tone_hz: {
    label: "Phát âm thanh (Hz)",
    json: {
      message0: "Phát âm thanh tần số %1 Hz",
      args0: [{ type: "input_value", name: "FREQ", check: "Number" }],
      previousStatement: null, nextStatement: null, colour: 160,
    },
    toolbox: { inputs: { FREQ: numShadow(440) } },
  },
  snaplab_set_servo_angle: {
    label: "Quay servo",
    json: {
      message0: "Quay %1 góc %2 độ",
      args0: [
        dropdown("PORT", [["Servo S1", "SERVO-1"], ["Servo S2", "SERVO-2"]]),
        { type: "input_value", name: "ANGLE", check: "Number" },
      ],
      previousStatement: null, nextStatement: null, colour: 210,
    },
    toolbox: { inputs: { ANGLE: numShadow(90) } },
  },
  snaplab_set_dc_motor_speed: {
    label: "Tốc độ động cơ DC",
    json: {
      message0: "Đặt tốc độ %1 là %2 %%",
      args0: [
        dropdown("PORT", [["Động cơ trái (M1)", "MOTOR-A"], ["Động cơ phải (M3)", "MOTOR-B"]]),
        { type: "input_value", name: "SPEED", check: "Number" },
      ],
      previousStatement: null, nextStatement: null, colour: 230,
    },
    toolbox: { inputs: { SPEED: numShadow(50) } },
  },
  snaplab_drive_motors: {
    label: "Lái xe",
    json: {
      message0: "Lái xe %1",
      args0: [dropdown("DIR", [["Tiến", "FORWARD"], ["Lùi", "BACKWARD"], ["Rẽ trái", "LEFT"], ["Rẽ phải", "RIGHT"], ["Dừng", "STOP"]])],
      previousStatement: null, nextStatement: null, colour: 230,
    },
  },
  snaplab_display_dashboard_value: {
    label: "Hiển thị lên bảng",
    json: {
      message0: "Hiển thị %1 lên bảng điều khiển: %2",
      args0: [{ type: "field_input", name: "LABEL", text: "khoảng cách" }, { type: "input_value", name: "VALUE" }],
      previousStatement: null, nextStatement: null, colour: 60,
    },
  },
  snaplab_on_button_pressed: {
    label: "Khi nhấn nút",
    json: {
      message0: "Khi nhấn nút %1",
      args0: [dropdown("BTN", [["A", "A"], ["B", "B"], ["A+B", "AB"]])],
      message1: "thì %1",
      args1: [{ type: "input_statement", name: "DO" }],
      previousStatement: null, nextStatement: null, colour: 40,
    },
  },
  snaplab_on_gamepad_key: {
    label: "Khi nhấn phím tay cầm",
    json: {
      message0: "Khi nhấn phím %1 trên tay cầm web",
      args0: [dropdown("KEY", [["Lên", "UP"], ["Xuống", "DOWN"], ["Trái", "LEFT"], ["Phải", "RIGHT"], ["Hành động", "ACTION"]])],
      message1: "thì %1",
      args1: [{ type: "input_statement", name: "DO" }],
      previousStatement: null, nextStatement: null, colour: 40,
    },
  },
  snaplab_read_light: {
    label: "Độ sáng",
    json: { message0: "Độ sáng môi trường", output: "Number", colour: 120 },
  },
  snaplab_read_temp: {
    label: "Nhiệt độ",
    json: { message0: "Nhiệt độ (°C)", output: "Number", colour: 120 },
  },
  snaplab_read_ultrasonic_cm: {
    label: "Khoảng cách siêu âm",
    json: { message0: "Khoảng cách siêu âm (cm)", output: "Number", colour: 120 },
  },
  snaplab_on_shake: {
    label: "Khi lắc micro:bit",
    json: {
      message0: "Khi lắc micro:bit",
      message1: "thì %1",
      args1: [{ type: "input_statement", name: "DO" }],
      previousStatement: null, nextStatement: null, colour: 40,
    },
  },
  snaplab_on_logo_touched: {
    label: "Khi chạm logo",
    json: {
      message0: "Khi chạm logo",
      message1: "thì %1",
      args1: [{ type: "input_statement", name: "DO" }],
      previousStatement: null, nextStatement: null, colour: 40,
    },
  },
  snaplab_random_int: {
    label: "Số ngẫu nhiên",
    json: {
      message0: "số ngẫu nhiên từ %1 đến %2",
      args0: [
        { type: "field_number", name: "MIN", value: 1, precision: 1 },
        { type: "field_number", name: "MAX", value: 6, precision: 1 },
      ],
      output: "Number", colour: 230,
    },
  },
  snaplab_show_number: {
    label: "Hiện số",
    json: {
      message0: "Hiện số %1 trên đèn LED",
      args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
      previousStatement: null, nextStatement: null, colour: 20,
    },
    toolbox: { inputs: { VALUE: numShadow(1) } },
  },
  snaplab_show_icon: {
    label: "Hiện hình",
    json: {
      message0: "Hiện hình %1 trên đèn LED",
      args0: [dropdown("ICON", [["☺ cười", "HAPPY"], ["☹ buồn", "SAD"], ["✓ đúng", "CHECK"], ["✕ sai", "CROSS"], ["↑ mũi tên", "ARROW_UP"], ["✊ búa", "ROCK"], ["✋ bao", "PAPER"], ["✌ kéo", "SCISSORS"], ["☀ mặt trời", "SUN"], ["☾ mặt trăng", "MOON"], ["♥ trái tim", "HEART"], ["♡ tim nhỏ", "HEART_SMALL"], ["🐟 cá 1", "FISH_1"], ["🐟 cá 2", "FISH_2"], ["💡 đèn sáng", "LAMP"], ["▫ tắt hết", "BLANK"], ["▲ núi lửa 1", "VOLCANO_1"], ["▲ núi lửa 2", "VOLCANO_2"], ["▲ núi lửa 3", "VOLCANO_3"], ["▲ núi lửa 4", "VOLCANO_4"], ["□ hình vuông", "SQUARE"], ["▫ vuông nhỏ", "SMALL_SQUARE"], ["◇ kim cương nhỏ", "SMALL_DIAMOND"], ["△ tam giác", "TRIANGLE"], ["☂ cái ô", "UMBRELLA"], ["▦ bàn cờ", "CHESSBOARD"], ["🏃 người que", "STICK_FIGURE"], ["🗡 thanh kiếm", "SWORD"]])],
      previousStatement: null, nextStatement: null, colour: 20,
    },
  },
  snaplab_show_text: {
    label: "Hiện chữ",
    json: {
      message0: "Hiện chữ %1 trên đèn LED",
      args0: [{ type: "field_input", name: "TEXT", text: "N" }],
      previousStatement: null, nextStatement: null, colour: 20,
    },
  },
  snaplab_show_shifted_letter: {
    label: "Hiện chữ đã dịch",
    json: {
      message0: "Hiện chữ cái %1 dịch đi %2 bước",
      args0: [
        dropdown("LETTER", Array.from({ length: 26 }, (_, i) => [String.fromCharCode(65 + i), String.fromCharCode(65 + i)] as [string, string])),
        { type: "input_value", name: "SHIFT", check: "Number" },
      ],
      previousStatement: null, nextStatement: null, colour: 20,
    },
    toolbox: { inputs: { SHIFT: numShadow(3) } },
  },
  snaplab_ml_label_is: {
    label: "Mô hình AI nhận ra",
    json: {
      message0: "Mô hình AI nhận ra cử chỉ %1 ?",
      args0: [dropdown("LABEL", [["đứng yên", "STILL"], ["vẫy tay", "WAVE"], ["lắc mạnh", "SHAKE"]])],
      output: "Boolean", colour: 120,
    },
  },
  snaplab_pir_detected: {
    label: "Cảm biến người",
    json: { message0: "Cảm biến PIR thấy người?", output: "Boolean", colour: 120 },
  },
  snaplab_ir_blocked: {
    label: "Cảm biến hồng ngoại",
    json: { message0: "Hồng ngoại thấy vật?", output: "Boolean", colour: 120 },
  },
  snaplab_rocker_is: {
    label: "Cần gạt",
    json: {
      message0: "Cần gạt đang đẩy %1 ?",
      args0: [dropdown("DIR", [["sang trái", "LEFT"], ["sang phải", "RIGHT"], ["lên", "UP"], ["xuống", "DOWN"]])],
      output: "Boolean", colour: 120,
    },
  },
  snaplab_module_button: {
    label: "Nút rời",
    json: { message0: "Nút rời đang được bấm?", output: "Boolean", colour: 120 },
  },
  snaplab_module_light: {
    label: "Độ sáng mô-đun",
    json: { message0: "Độ sáng ở mô-đun (0–1023)", output: "Number", colour: 120 },
  },
  snaplab_wom_servo: {
    label: "Quay servo (World of Module)",
    json: {
      message0: "Quay servo chân %1 góc %2 độ",
      args0: [dropdown("PIN", [["P1", "P1"], ["P2", "P2"]]), { type: "input_value", name: "ANGLE", check: "Number" }],
      previousStatement: null, nextStatement: null, colour: 210,
    },
    toolbox: { inputs: { ANGLE: numShadow(90) } },
  },
  snaplab_module_ultrasonic_cm: {
    label: "Khoảng cách siêu âm rời",
    json: { message0: "Khoảng cách siêu âm (cm) ở cổng P2·P3", output: "Number", colour: 120 },
  },
  snaplab_servo360: {
    label: "Quay servo 360°",
    json: {
      message0: "Quay servo %1 đến %2 độ",
      args0: [dropdown("PIN", [["P1", "P1"], ["P2", "P2"]]), { type: "input_value", name: "ANGLE", check: "Number" }],
      previousStatement: null, nextStatement: null, colour: 210,
    },
    toolbox: { inputs: { ANGLE: numShadow(180) } },
  },
  snaplab_module_rgb: {
    label: "Đèn RGB rời",
    json: {
      message0: "Đèn RGB rời: %1",
      args0: [dropdown("COLOR", [["trắng", "WHITE"], ["đỏ", "RED"], ["xanh lá", "GREEN"], ["xanh dương", "BLUE"], ["tắt", "OFF"]])],
      previousStatement: null, nextStatement: null, colour: 20,
    },
  },
  snaplab_tube_show: {
    label: "Màn 4 số",
    json: {
      message0: "Màn 4 số hiện %1",
      args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
      previousStatement: null, nextStatement: null, colour: 20,
    },
    toolbox: { inputs: { VALUE: numShadow(0) } },
  },
  snaplab_memory_set: {
    label: "Nhớ số",
    json: {
      message0: "Nhớ số %1",
      args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
      previousStatement: null, nextStatement: null, colour: 230,
    },
    toolbox: { inputs: { VALUE: numShadow(0) } },
  },
  snaplab_memory_add: {
    label: "Cộng vào số nhớ",
    json: {
      message0: "Cộng thêm %1 vào số nhớ",
      args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
      previousStatement: null, nextStatement: null, colour: 230,
    },
    toolbox: { inputs: { VALUE: numShadow(1) } },
  },
  snaplab_memory_get: {
    label: "Số đang nhớ",
    json: { message0: "Số đang nhớ", output: "Number", colour: 230 },
  },
  snaplab_keep_brightest: {
    label: "Nhớ góc sáng nhất",
    json: {
      message0: "Nếu độ sáng %1 là cao nhất thì nhớ góc %2",
      args0: [
        { type: "input_value", name: "LIGHT", check: "Number" },
        { type: "input_value", name: "ANGLE", check: "Number" },
      ],
      previousStatement: null, nextStatement: null, colour: 230,
    },
  },
  snaplab_best_angle: {
    label: "Góc sáng nhất",
    json: { message0: "Góc sáng nhất đã nhớ", output: "Number", colour: 230 },
  },
  snaplab_calibrate_compass: {
    label: "Hiệu chuẩn la bàn",
    json: { message0: "Hiệu chuẩn la bàn", previousStatement: null, nextStatement: null, colour: 40 },
  },
  snaplab_read_tilt_x: {
    label: "Độ nghiêng",
    json: { message0: "Độ nghiêng trái/phải (độ)", output: "Number", colour: 120 },
  },
  snaplab_read_compass_heading: {
    label: "Hướng la bàn",
    json: { message0: "Hướng la bàn (độ)", output: "Number", colour: 120 },
  },
  snaplab_read_sound_level: {
    label: "Mức âm thanh",
    json: { message0: "Mức âm thanh (0–255)", output: "Number", colour: 120 },
  },
  snaplab_map_value: {
    label: "Chuyển đổi khoảng giá trị",
    json: {
      // Three short rows instead of one 570 px line, which hardly fit in the workspace.
      message0: "Chuyển %1",
      args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
      message1: "từ %1 đến %2",
      args1: [
        { type: "field_number", name: "IN_MIN", value: 0 },
        { type: "field_number", name: "IN_MAX", value: 1023 },
      ],
      message2: "sang %1 đến %2",
      args2: [
        { type: "field_number", name: "OUT_MIN", value: 200 },
        { type: "field_number", name: "OUT_MAX", value: 1000 },
      ],
      inputsInline: false, output: "Number", colour: 230,
    },
  },
  snaplab_ai_hand_gesture_is: {
    label: "Cử chỉ tay",
    json: {
      message0: "Webcam thấy cử chỉ %1",
      args0: [dropdown("GESTURE", [["Nắm tay", "FIST"], ["Xòe tay", "OPEN"], ["Giơ 1 ngón", "ONE_FINGER"], ["Giơ ngón cái", "THUMB_UP"], ["Chữ V", "PEACE"]])],
      output: "Boolean", colour: 330,
    },
  },
  snaplab_ai_speech_contains: {
    label: "Giọng nói chứa từ",
    json: {
      message0: "Giọng nói có chứa từ %1",
      args0: [{ type: "field_input", name: "WORD", text: "đi" }],
      output: "Boolean", colour: 330,
    },
  },
  // ---- MakeCode-style blocks for the "Các dự án với microbit" lessons (names and shapes follow MakeCode) ----
  snaplab_on_start: {
    label: "Khi bắt đầu",
    json: {
      message0: "khi bắt đầu",
      message1: "%1",
      args1: [{ type: "input_statement", name: "DO" }],
      colour: 200,
    },
  },
  snaplab_on_pin_pressed: {
    label: "Khi chân được chạm",
    json: {
      message0: "khi chân %1 được chạm",
      args0: [dropdown("PIN", [["P0", "P0"], ["P1", "P1"], ["P2", "P2"]])],
      message1: "%1",
      args1: [{ type: "input_statement", name: "DO" }],
      colour: 290,
    },
  },
  snaplab_on_gesture: {
    label: "Khi có cử chỉ",
    json: {
      message0: "khi %1",
      args0: [dropdown("GESTURE", [["lắc", "SHAKE"], ["logo hướng lên", "LOGO_UP"], ["logo hướng xuống", "LOGO_DOWN"], ["nghiêng trái", "TILT_LEFT"], ["nghiêng phải", "TILT_RIGHT"], ["màn hình hướng lên", "SCREEN_UP"], ["màn hình úp xuống", "SCREEN_DOWN"]])],
      message1: "%1",
      args1: [{ type: "input_statement", name: "DO" }],
      colour: 290,
    },
  },
  snaplab_on_logo_pressed: {
    label: "Khi chạm logo",
    json: {
      message0: "khi chạm logo",
      message1: "%1",
      args1: [{ type: "input_statement", name: "DO" }],
      colour: 290,
    },
  },
  snaplab_on_radio_number: {
    label: "Khi radio nhận được số",
    json: {
      message0: "khi radio nhận được số",
      message1: "%1",
      args1: [{ type: "input_statement", name: "DO" }],
      colour: 330,
    },
  },
  snaplab_on_radio_string: {
    label: "Khi radio nhận được chuỗi",
    json: {
      message0: "khi radio nhận được chuỗi",
      message1: "%1",
      args1: [{ type: "input_statement", name: "DO" }],
      colour: 330,
    },
  },
  snaplab_on_ml_start: {
    label: "Khi AI nhận ra",
    json: {
      message0: "khi AI nhận ra %1",
      args0: [dropdown("ACTION", [["đứng yên", "STILL"], ["ném bóng", "TOSS"], ["đá bóng", "KICK"]])],
      message1: "%1",
      args1: [{ type: "input_statement", name: "DO" }],
      colour: 330,
    },
  },
  snaplab_light_level: {
    label: "Mức ánh sáng",
    json: { message0: "mức ánh sáng", output: "Number", colour: 290 },
  },
  snaplab_analog_read_pin: {
    label: "Đọc analog chân",
    json: { message0: "đọc analog chân %1", args0: [dropdown("PIN", [["P0", "P0"], ["P1", "P1"], ["P2", "P2"]])], output: "Number", colour: 0 },
  },
  snaplab_pin_is_pressed: {
    label: "Chân đang được chạm",
    json: { message0: "chân %1 đang được chạm", args0: [dropdown("PIN", [["P0", "P0"], ["P1", "P1"], ["P2", "P2"]])], output: "Boolean", colour: 290 },
  },
  snaplab_logo_is_pressed: {
    label: "Logo đang được chạm",
    json: { message0: "logo đang được chạm", output: "Boolean", colour: 290 },
  },
  snaplab_button_is_pressed: {
    label: "Nút đang được nhấn",
    json: { message0: "nút %1 đang được nhấn", args0: [dropdown("BTN", [["A", "A"], ["B", "B"], ["A+B", "AB"]])], output: "Boolean", colour: 290 },
  },
  snaplab_running_time: {
    label: "Thời gian chạy (ms)",
    json: { message0: "thời gian chạy (ms)", output: "Number", colour: 290 },
  },
  snaplab_servo_write_pin: {
    label: "Servo ghi chân",
    json: {
      message0: "servo ghi chân %1 góc %2",
      args0: [dropdown("PIN", [["P0", "P0"], ["P1", "P1"], ["P2", "P2"]]), { type: "input_value", name: "ANGLE", check: "Number" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 0,
    },
    toolbox: { inputs: { ANGLE: numShadow(180) } },
  },
  snaplab_servo_run_pin: {
    label: "Servo 360° chạy",
    json: {
      message0: "servo 360° chân %1 chạy tốc độ %2 %%",
      args0: [dropdown("PIN", [["P0", "P0"], ["P1", "P1"], ["P2", "P2"]]), { type: "input_value", name: "SPEED", check: "Number" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 0,
    },
    toolbox: { inputs: { SPEED: numShadow(100) } },
  },
  snaplab_servo_stop_pin: {
    label: "Dừng servo 360°",
    json: { message0: "dừng servo 360° chân %1", args0: [dropdown("PIN", [["P0", "P0"], ["P1", "P1"], ["P2", "P2"]])], previousStatement: null, nextStatement: null, colour: 0 },
  },
  snaplab_digital_write_pin: {
    label: "Ghi digital chân",
    json: {
      message0: "ghi digital chân %1 thành %2",
      args0: [dropdown("PIN", [["P0", "P0"], ["P1", "P1"], ["P2", "P2"]]), { type: "input_value", name: "VALUE", check: "Number" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 0,
    },
    toolbox: { inputs: { VALUE: numShadow(1) } },
  },
  snaplab_show_leds: {
    label: "Hiện đèn LED",
    json: {
      message0: "hiện đèn LED",
      message1: "%1 %2 %3 %4 %5",
      args1: [{ type: "field_checkbox", name: "L0", checked: false }, { type: "field_checkbox", name: "L1", checked: false }, { type: "field_checkbox", name: "L2", checked: false }, { type: "field_checkbox", name: "L3", checked: false }, { type: "field_checkbox", name: "L4", checked: false }],
      message2: "%1 %2 %3 %4 %5",
      args2: [{ type: "field_checkbox", name: "L5", checked: false }, { type: "field_checkbox", name: "L6", checked: false }, { type: "field_checkbox", name: "L7", checked: false }, { type: "field_checkbox", name: "L8", checked: false }, { type: "field_checkbox", name: "L9", checked: false }],
      message3: "%1 %2 %3 %4 %5",
      args3: [{ type: "field_checkbox", name: "L10", checked: false }, { type: "field_checkbox", name: "L11", checked: false }, { type: "field_checkbox", name: "L12", checked: false }, { type: "field_checkbox", name: "L13", checked: false }, { type: "field_checkbox", name: "L14", checked: false }],
      message4: "%1 %2 %3 %4 %5",
      args4: [{ type: "field_checkbox", name: "L15", checked: false }, { type: "field_checkbox", name: "L16", checked: false }, { type: "field_checkbox", name: "L17", checked: false }, { type: "field_checkbox", name: "L18", checked: false }, { type: "field_checkbox", name: "L19", checked: false }],
      message5: "%1 %2 %3 %4 %5",
      args5: [{ type: "field_checkbox", name: "L20", checked: false }, { type: "field_checkbox", name: "L21", checked: false }, { type: "field_checkbox", name: "L22", checked: false }, { type: "field_checkbox", name: "L23", checked: false }, { type: "field_checkbox", name: "L24", checked: false }],
      previousStatement: null, nextStatement: null, colour: 230,
    },
  },
  snaplab_plot: {
    label: "Bật đèn",
    json: {
      message0: "bật đèn x %1 y %2",
      args0: [{ type: "input_value", name: "X", check: "Number" }, { type: "input_value", name: "Y", check: "Number" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 260,
    },
    toolbox: { inputs: { X: numShadow(0), Y: numShadow(0) } },
  },
  snaplab_unplot: {
    label: "Tắt đèn",
    json: {
      message0: "tắt đèn x %1 y %2",
      args0: [{ type: "input_value", name: "X", check: "Number" }, { type: "input_value", name: "Y", check: "Number" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 260,
    },
    toolbox: { inputs: { X: numShadow(0), Y: numShadow(0) } },
  },
  snaplab_plot_bar_graph: {
    label: "Vẽ biểu đồ cột",
    json: {
      message0: "vẽ biểu đồ cột %1 tối đa %2",
      args0: [{ type: "input_value", name: "VALUE", check: "Number" }, { type: "input_value", name: "HIGH", check: "Number" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 260,
    },
    toolbox: { inputs: { VALUE: numShadow(0), HIGH: numShadow(1023) } },
  },
  snaplab_clear_screen: {
    label: "Xóa màn hình",
    json: { message0: "xóa màn hình", previousStatement: null, nextStatement: null, colour: 230 },
  },
  snaplab_radio_set_group: {
    label: "Radio đặt nhóm",
    json: {
      message0: "radio đặt nhóm %1",
      args0: [{ type: "field_number", name: "GROUP", value: 1, min: 0, max: 255, precision: 1 }],
      previousStatement: null, nextStatement: null, colour: 330,
    },
  },
  snaplab_radio_send_number: {
    label: "Radio gửi số",
    json: {
      message0: "radio gửi số %1",
      args0: [{ type: "input_value", name: "VALUE", check: "Number" }],
      previousStatement: null, nextStatement: null, colour: 330,
    },
    toolbox: { inputs: { VALUE: numShadow(0) } },
  },
  snaplab_radio_send_string: {
    label: "Radio gửi chuỗi",
    json: {
      message0: "radio gửi chuỗi %1",
      args0: [{ type: "field_input", name: "TEXT", text: "ném bóng" }],
      previousStatement: null, nextStatement: null, colour: 330,
    },
  },
  snaplab_radio_received_number: {
    label: "Số nhận được",
    json: { message0: "số nhận được", output: "Number", colour: 330 },
  },
};

/** Built-in Blockly blocks the curriculum references, with friendly toolbox defaults. */
const BUILTIN_TOOLBOX: Record<string, { label: string; extra?: Record<string, unknown> }> = {
  controls_if: { label: "Nếu … thì" },
  controls_repeat_ext: { label: "Lặp lại", extra: { inputs: { TIMES: numShadow(3) } } },
  controls_for: {
    label: "Đếm từ … đến …",
    extra: {
      fields: { VAR: { name: "i" } },
      inputs: { FROM: numShadow(0), TO: numShadow(5), BY: numShadow(1) },
    },
  },
  controls_whileUntil: { label: "Lặp khi …" },
  logic_compare: { label: "So sánh", extra: { inputs: { B: numShadow(10) } } },
  logic_operation: { label: "Và / Hoặc" },
  math_arithmetic: { label: "Phép tính", extra: { inputs: { A: numShadow(1), B: numShadow(1) } } },
  procedures_defnoreturn: { label: "Định nghĩa hàm" },
  math_modulo: { label: "Số dư", extra: { inputs: { DIVIDEND: numShadow(7), DIVISOR: numShadow(2) } } },
};

/**
 * Flyout overrides for one lesson: the same block type, but pre-shaped for the exercise.
 * Lesson 20 needs a three-way split by distance, so its "if" comes with one "else if" and an "else".
 */
const LESSON_BLOCK_PRESETS: Record<string, Record<string, Record<string, unknown>>> = {
  "lesson-20": { controls_if: { extraState: { elseIfCount: 1, hasElse: true } } },
  "lesson-25": { controls_if: { extraState: { hasElse: true } } },
  // States of matter: "if colder than 0 … else if colder than 100 … else …".
  "project-08": { controls_if: { extraState: { elseIfCount: 1, hasElse: true } } },
};

export const BLOCK_LABELS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(CUSTOM_BLOCKS).map(([k, v]) => [k, v.label])),
  ...Object.fromEntries(Object.entries(BUILTIN_TOOLBOX).map(([k, v]) => [k, v.label])),
  math_number: "Số",
  variables_get: "Biến đếm",
  variables_set: "Đặt biến",
  math_change: "Đổi biến",
  math_arithmetic: "Phép tính",
};

let registered = false;

/** Registers the Vietnamese SnapLab blocks once (safe under React StrictMode). */
export function registerSnapLabBlocks() {
  if (registered) return;
  registered = true;
  Blockly.setLocale(Vi as unknown as { [key: string]: string });
  Blockly.common.defineBlocksWithJsonArray(
    Object.entries(CUSTOM_BLOCKS).map(([type, def]) => ({ type, tooltip: def.label, ...def.json })),
  );
}

/**
 * The toolbox is a column of categories (like MakeCode). Its flyout opens on a click and closes after a block is
 * dragged out, so the workspace stays wide: a permanent flyout was up to 80% of it and covered the blocks.
 */
const CATEGORIES = [
  { id: "control", name: "Điều khiển", colour: "#5ba55b" },
  { id: "sensing", name: "Cảm biến", colour: "#3b9eff" },
  { id: "action", name: "Hành động", colour: "#ff8c1a" },
  { id: "math", name: "Số", colour: "#6c63d9" },
  { id: "functions", name: "Hàm", colour: "#e0467c" },
  { id: "pins", name: "Chân cắm", colour: "#c0392b" },
  { id: "radio", name: "Radio", colour: "#e3008c" },
] as const;

/** Lessons that list "variables_set" get MakeCode's Variables drawer: "make a variable", set, change and get. */
const VARIABLE_BLOCKS = ["variables_set", "math_change", "variables_get"];

type CategoryId = (typeof CATEGORIES)[number]["id"];

const CATEGORY_OF: Record<string, CategoryId> = {
  controls_if: "control", controls_repeat_ext: "control", controls_for: "control", controls_whileUntil: "control",
  snaplab_forever: "control", logic_compare: "control", logic_operation: "control", snaplab_wait_seconds: "control", snaplab_wait_ms: "control",
  snaplab_read_light: "sensing", snaplab_read_temp: "sensing", snaplab_read_ultrasonic_cm: "sensing",
  snaplab_on_button_pressed: "sensing", snaplab_on_gamepad_key: "sensing",
  snaplab_on_shake: "sensing", snaplab_on_logo_touched: "sensing", snaplab_read_tilt_x: "sensing", snaplab_ml_label_is: "sensing",
  snaplab_read_compass_heading: "sensing", snaplab_read_sound_level: "sensing",
  snaplab_show_number: "action", snaplab_show_icon: "action", snaplab_show_text: "action", snaplab_show_shifted_letter: "action", snaplab_calibrate_compass: "action",
  snaplab_random_int: "math",
  snaplab_pir_detected: "sensing", snaplab_ir_blocked: "sensing", snaplab_rocker_is: "sensing",
  snaplab_module_button: "sensing", snaplab_module_light: "sensing",
  snaplab_wom_servo: "action", snaplab_module_ultrasonic_cm: "sensing",
  snaplab_servo360: "action", snaplab_module_rgb: "action", snaplab_tube_show: "action",
  snaplab_memory_set: "math", snaplab_memory_add: "math", snaplab_memory_get: "math",
  snaplab_keep_brightest: "math", snaplab_best_angle: "math",
  snaplab_ai_hand_gesture_is: "sensing", snaplab_ai_speech_contains: "sensing",
  snaplab_set_rgb: "action", snaplab_play_beep: "action", snaplab_play_tone_hz: "action", snaplab_set_servo_angle: "action",
  snaplab_set_dc_motor_speed: "action", snaplab_drive_motors: "action", snaplab_display_dashboard_value: "action",
  snaplab_map_value: "math", math_number: "math", math_arithmetic: "math", variables_get: "math",
  procedures_defnoreturn: "functions", procedures_callnoreturn: "functions",
  snaplab_on_start: "control", math_modulo: "math",
  snaplab_on_pin_pressed: "sensing", snaplab_on_gesture: "sensing", snaplab_on_logo_pressed: "sensing", snaplab_on_ml_start: "sensing",
  snaplab_light_level: "sensing", snaplab_pin_is_pressed: "sensing", snaplab_logo_is_pressed: "sensing",
  snaplab_button_is_pressed: "sensing", snaplab_running_time: "sensing",
  snaplab_show_leds: "action", snaplab_plot: "action", snaplab_unplot: "action", snaplab_plot_bar_graph: "action", snaplab_clear_screen: "action",
  snaplab_servo_write_pin: "pins", snaplab_servo_run_pin: "pins", snaplab_servo_stop_pin: "pins",
  snaplab_digital_write_pin: "pins", snaplab_analog_read_pin: "pins",
  snaplab_radio_set_group: "radio", snaplab_radio_send_number: "radio", snaplab_radio_send_string: "radio",
  snaplab_on_radio_number: "radio", snaplab_on_radio_string: "radio", snaplab_radio_received_number: "radio",
};

/** Builds the toolbox from a lesson's `defaultBlocklyBlocks`. Unknown ids are skipped; empty categories are left out. */
export function buildToolbox(
  blockTypes: string[],
  procedureNames: string[] = [],
  lessonId?: string,
): Blockly.utils.toolbox.ToolboxDefinition {
  const items: Record<string, unknown>[] = [];
  const presets = (lessonId && LESSON_BLOCK_PRESETS[lessonId]) || {};
  for (const type of blockTypes) {
    if (CUSTOM_BLOCKS[type]) items.push({ kind: "block", type, ...CUSTOM_BLOCKS[type].toolbox, ...presets[type] });
    else if (BUILTIN_TOOLBOX[type]) items.push({ kind: "block", type, ...BUILTIN_TOOLBOX[type].extra, ...presets[type] });
  }
  // A call block is offered for every function the student has defined.
  for (const name of procedureNames) {
    items.push({ kind: "block", type: "procedures_callnoreturn", extraState: { name, params: [] } });
  }
  // Numbers are needed to build comparisons and values.
  items.push({ kind: "block", type: "math_number" });
  // The loop variable can only be used if its getter is in the toolbox.
  if (blockTypes.includes("controls_for")) {
    items.push({ kind: "block", type: "variables_get", fields: { VAR: { name: "i" } } });
    if (!blockTypes.includes("math_arithmetic")) items.push({ kind: "block", type: "math_arithmetic", inputs: { A: numShadow(1), B: numShadow(1) } });
  }

  const contents = CATEGORIES.map((category) => ({
    kind: "category",
    name: category.name,
    colour: category.colour,
    contents: items.filter((item) => CATEGORY_OF[String(item.type)] === category.id),
  })).filter((category) => category.contents.length > 0);
  if (blockTypes.includes("variables_set")) {
    // Blockly fills this drawer itself, with a "Tạo biến..." button and the blocks for each variable.
    (contents as Record<string, unknown>[]).push({ kind: "category", name: "Biến", colour: "#dc143c", custom: "VARIABLE" });
  }
  return { kind: "categoryToolbox", contents } as unknown as Blockly.utils.toolbox.ToolboxDefinition;
}

/** Every block of a toolbox in one list, whichever category it sits in (for tests and checks). */
export function flattenToolbox(toolbox: Blockly.utils.toolbox.ToolboxDefinition): Record<string, unknown>[] {
  const { contents } = toolbox as unknown as { contents: { contents?: Record<string, unknown>[]; custom?: string }[] };
  return contents.flatMap((category) =>
    category.custom === "VARIABLE" ? VARIABLE_BLOCKS.map((type) => ({ kind: "block", type })) : (category.contents ?? []));
}

export function isCustomBlock(type: string) {
  return type in CUSTOM_BLOCKS;
}
