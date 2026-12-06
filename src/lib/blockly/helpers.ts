/**
 * Hardware helper snippets for the generated MicroPython programs.
 * Kept free of Blockly imports so it can be tested on its own.
 */
import { BOARD_LABEL, type MicrobitBoard } from "@/lib/hardware/boards";

export type Board = MicrobitBoard;
export { BOARD_LABEL };

/** One MicroPython snippet per helper group. The code is the same for V1 and V2 unless a group says otherwise. */
type Helper = { microbit: string };

const HELPERS: Record<string, Helper> = {
  base: {
    microbit: `from microbit import *
import utime
import music
import microbit


def wait_ms(ms):
    sleep(int(ms))
`,
  },

  // --- Siêu âm HC-SR04P (PH2.0-1): Trigger 10µs, đo độ rộng xung Echo ---
  ultrasonic: {
    microbit: `_trig = pin0   # PH2.0-1: Trig = P0
_echo = pin1   # PH2.0-1: Echo = P1


def read_distance_cm():
    _trig.write_digital(0)
    utime.sleep_us(2)
    _trig.write_digital(1)
    utime.sleep_us(10)        # xung Trigger 10µs
    _trig.write_digital(0)
    duration = microbit.pulse_in(_echo, 1, 30000)   # độ rộng xung Echo (µs)
    if duration < 0:
        return 999            # không thấy vật cản
    return (duration * 0.0343) / 2   # cm = (thời gian × tốc độ âm thanh) / 2
`,
  },

  // --- Ánh sáng: ma trận LED 5x5 của micro:bit tự làm cảm biến, không cần nối dây (V1 và V2) ---
  light: {
    microbit: `def read_light():
    # display.read_light_level() cho 0–255; đổi sang thang 0–1000
    return round(display.read_light_level() * 1000 / 255)
`,
  },

  // --- Nhiệt độ & độ ẩm (PH2.0-2 Digital) ---
  temp: {
    microbit: `def read_temp():
    return temperature()    # hàm temperature() tích hợp sẵn trên micro:bit (°C)
`,
  },

  // --- Servo SG90 (SERVO-1/2): PWM 50Hz, xung 0.5ms–2.5ms ứng với 0°–180° ---
  servo: {
    microbit: `_servos = {"SERVO-1": pin15, "SERVO-2": pin16}   # SERVO-1 = P15, SERVO-2 = P16
for _p in _servos.values():
    _p.set_analog_period(20)                # 50Hz = chu kỳ 20ms


def set_servo(port, angle):
    angle = max(0, min(180, angle))
    pulse_ms = 0.5 + (angle / 180) * 2.0    # 0.5ms → 2.5ms
    _servos[port].write_analog(int(pulse_ms / 20 * 1023))
`,
  },

  // Ma trận LED 5x5 của micro:bit chỉ có màu đỏ: mỗi tín hiệu là một hình (xem src/lib/microbit/led-patterns.ts)
  rgb: {
    microbit: `def set_rgb(color):
    if color == "RED":
        display.show(Image.NO)             # dấu ✕: dừng
    elif color == "GREEN":
        display.show(Image.ARROW_N)        # mũi tên ↑: đi
    elif color == "YELLOW":
        display.show(Image.DIAMOND_SMALL)  # hình thoi nhỏ: chậm lại
    else:
        display.clear()
`,
  },

  buzzer: {
    microbit: `def play_tone(freq):
    music.pitch(int(max(20, freq)), 100)


def stop_tone():
    music.stop()


def beep():
    music.pitch(1000, 150)
`,
  },

  motors: {
    // micro:bit motors go through an I2C driver whose protocol is not defined yet.
    microbit: `def set_motor(port, speed):
    raise NotImplementedError("Động cơ DC chưa hỗ trợ trên micro:bit")


def drive(direction, speed=70):
    raise NotImplementedError("Động cơ DC chưa hỗ trợ trên micro:bit")
`,
  },

  button: {
    microbit: `def button_pressed(name):
    return button_a.is_pressed() if name == "A" else button_b.is_pressed()
`,
  },

  dashboard: {
    microbit: `def show_value(label, value):
    print('{"device":"microbit","%s":%s}' % (label, value))
`,
  },

  browser: {
    microbit: `uart.init(baudrate=115200)


def browser_event():
    # Trình duyệt gửi từng dòng qua cổng USB, ví dụ "gamepad:UP" hoặc "gesture:FIST"
    if uart.any():
        line = uart.readline()
        if line:
            return str(line, "utf-8").strip()
    return ""
`,
  },

  display: {
    microbit: `def show_number(n):
    display.show(str(int(n)))


def show_icon(name):
    icons = {"HAPPY": Image.HAPPY, "SAD": Image.SAD, "CHECK": Image.YES, "CROSS": Image.NO, "ARROW_UP": Image.ARROW_N}
    display.show(icons.get(name, Image.HAPPY))


def show_text(text):
    display.show(text)
`,
  },

  accel: {
    microbit: `import math


def read_tilt_x():
    # accelerometer.get_x() is in milli-g (about -1024..1024); turn it into degrees
    ratio = max(-1.0, min(1.0, accelerometer.get_x() / 1024))
    return round(math.asin(ratio) * 180 / math.pi)


def was_shaken():
    return accelerometer.was_gesture("shake")
`,
  },

  compass: {
    microbit: `def calibrate_compass():
    compass.calibrate()    # the micro:bit asks the student to draw a circle with the LEDs


def read_heading():
    return compass.heading()
`,
  },

  rand: {
    microbit: `import random


def random_int(low, high):
    return random.randint(int(min(low, high)), int(max(low, high)))
`,
  },

  sound: {
    microbit: `def read_sound():
    return microphone.sound_level()    # micro:bit V2 only
`,
  },

  logo: {
    microbit: `def logo_touched():
    return pin_logo.is_touched()    # micro:bit V2 only
`,
  },

  mapping: {
    microbit: `def map_value(x, in_min, in_max, out_min, out_max):
    if in_max == in_min:
        return out_min
    return (x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min
`,
  },
};

/** Which helper groups each block needs. */
export const NEEDS: Record<string, string[]> = {
  snaplab_set_rgb: ["rgb"],
  snaplab_play_beep: ["buzzer"],
  snaplab_play_tone_hz: ["buzzer"],
  snaplab_read_ultrasonic_cm: ["ultrasonic"],
  snaplab_read_light: ["light"],
  snaplab_read_temp: ["temp"],
  snaplab_set_servo_angle: ["servo"],
  snaplab_set_dc_motor_speed: ["motors"],
  snaplab_drive_motors: ["motors"],
  snaplab_on_button_pressed: ["button"],
  snaplab_display_dashboard_value: ["dashboard"],
  snaplab_on_gamepad_key: ["browser"],
  snaplab_ai_hand_gesture_is: ["browser"],
  snaplab_ai_speech_contains: ["browser"],
  snaplab_map_value: ["mapping"],
  snaplab_show_number: ["display"],
  snaplab_show_icon: ["display"],
  snaplab_show_text: ["display"],
  snaplab_read_tilt_x: ["accel"],
  snaplab_on_shake: ["accel"],
  snaplab_calibrate_compass: ["compass"],
  snaplab_read_compass_heading: ["compass"],
  snaplab_random_int: ["rand"],
  snaplab_read_sound_level: ["sound"],
  snaplab_on_logo_touched: ["logo"],
};

/** Blocks that only make sense inside a repeating program. */
export const LOOP_TRIGGERS = new Set([
  "snaplab_read_ultrasonic_cm", "snaplab_read_light", "snaplab_read_temp",
  "snaplab_on_button_pressed", "snaplab_on_gamepad_key", "snaplab_on_shake", "snaplab_on_logo_touched",
  "snaplab_read_tilt_x", "snaplab_read_compass_heading", "snaplab_read_sound_level",
  "snaplab_ai_hand_gesture_is", "snaplab_ai_speech_contains",
]);

/** Blocks that have no working implementation on a board yet. */
export const UNSUPPORTED: Record<Board, Set<string>> = {
  // The microphone and the touch logo only exist on the V2 board.
  v1: new Set(["snaplab_set_dc_motor_speed", "snaplab_drive_motors", "snaplab_read_sound_level", "snaplab_on_logo_touched"]),
  v2: new Set(["snaplab_set_dc_motor_speed", "snaplab_drive_motors"]),
};

export function buildPrelude(_board: Board, blockTypes: Iterable<string>): string {
  const needs = new Set<string>(["base"]);
  for (const t of blockTypes) NEEDS[t]?.forEach((n) => needs.add(n));
  return Object.keys(HELPERS)
    .filter((k) => needs.has(k))
    .map((k) => HELPERS[k].microbit)
    .filter(Boolean)
    .join("\n\n");
}
