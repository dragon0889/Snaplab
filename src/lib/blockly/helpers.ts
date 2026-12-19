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

  // --- Ultrasonic on the Super:bit: Trig = P1, Echo = P2 (Yahboom's wiring diagram; P0 is the board's buzzer) ---
  ultrasonic: {
    microbit: `import machine

_trig = pin1   # Super:bit: Trig = P1
_echo = pin2   # Super:bit: Echo = P2


def read_distance_cm():
    _trig.write_digital(0)
    utime.sleep_us(2)
    _trig.write_digital(1)
    utime.sleep_us(10)        # xung Trigger 10µs
    _trig.write_digital(0)
    duration = machine.time_pulse_us(_echo, 1, 30000)   # độ rộng xung Echo (µs)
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

  // --- Super:bit servos and DC motors sit behind a PCA9685 PWM chip on I2C, not on micro:bit pins.
  // Addresses and registers follow Yahboom's SuperBitLibV2 MakeCode driver. ---
  pca9685: {
    microbit: `def _pca_write(register, value):
    i2c.write(0x40, bytes([register, value]))


_pca_write(0x00, 0x10)    # sleep, so the frequency can be set
_pca_write(0xFE, 121)     # 50 Hz
_pca_write(0x00, 0x00)
sleep(5)
_pca_write(0x00, 0xA1)    # wake up, auto-increment registers


def _pwm(channel, duty):    # duty 0..4095
    i2c.write(0x40, bytes([0x06 + 4 * channel, 0, 0, duty & 0xFF, duty >> 8]))
`,
  },

  servo: {
    microbit: `_SERVOS = {"SERVO-1": 0, "SERVO-2": 1}    # headers S1 and S2


def set_servo(port, angle):
    angle = max(0, min(180, angle))
    pulse_us = 600 + angle * 10            # 0.6ms → 2.4ms
    _pwm(_SERVOS[port], int(pulse_us * 4096 / 20000))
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

  // Left wheel on M1, right wheel on M3, as in Yahboom's car programs: (forward channel, backward channel).
  motors: {
    microbit: `_MOTORS = {"MOTOR-A": (9, 8), "MOTOR-B": (12, 13)}    # M1, M3
_WHEELS = {"FORWARD": (1, 1), "BACKWARD": (-1, -1), "LEFT": (-1, 1), "RIGHT": (1, -1), "STOP": (0, 0)}


def set_motor(port, speed):    # speed -100..100
    speed = max(-100, min(100, speed))
    forward, backward = _MOTORS[port]
    duty = int(abs(speed) * 4095 / 100)
    _pwm(forward, duty if speed > 0 else 0)
    _pwm(backward, duty if speed < 0 else 0)


def drive(direction, speed=60):
    left, right = _WHEELS[direction]
    set_motor("MOTOR-A", left * speed)
    set_motor("MOTOR-B", right * speed)


set_motor("MOTOR-A", 0)    # the chip keeps its last value when the micro:bit restarts
set_motor("MOTOR-B", 0)
`,
  },

  button: {
    microbit: `def button_pressed(name):
    if name == "AB":
        return button_a.is_pressed() and button_b.is_pressed()
    return button_a.is_pressed() if name == "A" else button_b.is_pressed()
`,
  },

  dashboard: {
    microbit: `def show_value(label, value):
    print('{"device":"microbit","%s":%s}' % (label, value))
`,
  },

  // Commands from the browser over USB, one per line (see src/lib/hardware/board-commands.ts).
  // Every check first reads what has arrived, so several "if" blocks all see the same state.
  browser: {
    microbit: `uart.init(baudrate=115200)

_rx = b""
_gesture = "NONE"       # stays until the browser sends another one
_speech = ""            # kept for a short moment, like in the simulator
_speech_at = 0
_keys = set()           # key presses not handled yet


def _read_browser():
    global _rx, _gesture, _speech, _speech_at
    if uart.any():
        _rx = (_rx + (uart.read() or b""))[-200:]
    while b"\\n" in _rx:
        line, _rx = _rx.split(b"\\n", 1)
        try:
            kind, value = str(line, "utf-8").strip().split(":", 1)
        except ValueError:
            continue    # a broken line: wait for the next one
        if kind == "gesture":
            _gesture = value
        elif kind == "speech":
            _speech = value
            _speech_at = utime.ticks_ms()
        elif kind == "gamepad":
            _keys.add(value)
        elif kind == "brake" and "drive" in globals():
            drive("STOP")


def gesture_is(name):
    _read_browser()
    return _gesture == name


def speech_has(word):
    _read_browser()
    return word != "" and word in _speech and utime.ticks_diff(utime.ticks_ms(), _speech_at) < 1600


def gamepad_pressed(key):
    _read_browser()
    if key in _keys:
        _keys.remove(key)
        return True
    return False
`,
  },

  display: {
    microbit: `def show_number(n):
    display.show(str(int(n)))


def show_icon(name):
    icons = {"HAPPY": Image.HAPPY, "SAD": Image.SAD, "CHECK": Image.YES, "CROSS": Image.NO, "ARROW_UP": Image.ARROW_N, "ROCK": Image("00000:09990:09990:09990:00000"), "PAPER": Image("99999:90009:90009:90009:99999"), "SCISSORS": Image("90009:09090:00900:09090:90009"), "SUN": Image("90909:09990:99999:09990:90909"), "MOON": Image("00990:09900:09900:09900:00990"), "HEART_SMALL": Image("00000:09090:09990:00900:00000"), "FISH_1": Image("00000:09900:90999:09900:00000"), "FISH_2": Image("00000:00990:09999:00990:00000"), "LAMP": Image("99999:99999:99999:99999:99999"), "BLANK": Image("00000:00000:00000:00000:00000"), "HEART": Image("09090:99999:99999:09990:00900"), "VOLCANO_1": Image("00000:00000:00000:00900:09990"), "VOLCANO_2": Image("00000:00000:00900:09990:99999"), "VOLCANO_3": Image("00900:09090:00900:09990:99999"), "VOLCANO_4": Image("90909:09090:90909:09990:99999")}
    display.show(icons.get(name, Image.HAPPY))


def show_text(text):
    display.show(text)


def show_shifted_letter(letter, shift):
    # Caesar cipher: move the letter along the alphabet and wrap around after Z
    display.show(chr((ord(letter) - 65 + int(shift)) % 26 + 65))
`,
  },

  ml: {
    microbit: `def ml_label_is(label):
    # Stand-in for a CreateAI model: decide from how strongly the board moves
    if label == "SHAKE":
        return accelerometer.was_gesture("shake")
    strength = abs(accelerometer.get_x()) + abs(accelerometer.get_y()) + abs(accelerometer.get_z() - 1024)
    if label == "WAVE":
        return 250 < strength and not accelerometer.was_gesture("shake")
    return strength <= 250


def ml_label():
    # Stand-in for a CreateAI sports model: a strong up-down swing is a toss, a strong forward kick is a kick.
    # On a real board, train the model on createai.microbit.org and open it in MakeCode.
    x, y, z = accelerometer.get_x(), accelerometer.get_y(), accelerometer.get_z()
    if abs(y) > 1500:
        return "TOSS"
    if abs(x) + abs(z) > 2500:
        return "KICK"
    return "STILL"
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

  // --- World of Module Sensor Kit (pins follow Yahboom's wiring diagrams and MIT-licensed MakeCode drivers) ---
  pir: {
    microbit: `def pir_detected():
    return pin0.read_digital() == 1    # PIR module on P0
`,
  },

  ir: {
    microbit: `def ir_blocked():
    pin2.set_pull(pin2.PULL_UP)
    return pin2.read_digital() == 0    # infrared module on P2: 0 means something is there
`,
  },

  rocker: {
    microbit: `def rocker_is(direction):
    display.off()    # P3 is shared with the LED matrix
    x = pin2.read_analog()
    y = pin3.read_analog()
    state = "NONE"
    if x < 100:
        state = "LEFT"
    elif x > 700:
        state = "RIGHT"
    elif y < 100:
        state = "DOWN"
    elif y > 700:
        state = "UP"
    return state == direction
`,
  },

  module_button: {
    microbit: `def module_button_pressed():
    display.off()    # P10 is shared with the LED matrix
    pin10.set_pull(pin10.PULL_UP)
    return pin10.read_digital() == 0
`,
  },

  module_light: {
    microbit: `def read_module_light():
    return 1023 - pin2.read_analog()    # light module on P2: brighter is higher
`,
  },

  // World of Module servo on header P1 or P2, driven straight from the micro:bit pin. The kit's servo turns 270°
  // over a 0.5-2.5 ms pulse (Yahboom's "Servo(270)" block); the lessons use 0-180 degrees of it. Not tried on the kit yet.
  wom_servo: {
    microbit: `def wom_servo(pin_name, angle):
    pin = pin1 if pin_name == "P1" else pin2
    angle = max(0, min(180, angle))
    pin.set_analog_period(20)
    pin.write_analog(round((500 + angle * 2000 / 270) * 1023 / 20000))
`,
  },

  // World of Module ultrasonic module on the P2·P3 socket: Trig = P2, Echo = P3 (Yahboom's "Flying penguin" diagram).
  // P3 is also an LED matrix column, so the matrix is switched off.
  module_ultrasonic: {
    microbit: `import machine


def read_module_distance_cm():
    display.off()
    pin2.write_digital(0)
    utime.sleep_us(2)
    pin2.write_digital(1)
    utime.sleep_us(10)
    pin2.write_digital(0)
    duration = machine.time_pulse_us(pin3, 1, 30000)
    if duration < 0:
        return 999
    return (duration * 0.0343) / 2
`,
  },

  servo360: {
    microbit: `def servo360(pin_name, angle):
    pin = pin1 if pin_name == "P1" else pin2
    angle = max(0, min(360, angle))
    pin.set_analog_period(20)
    # 500-2500 us pulse covers 0-360 degrees
    pin.write_analog(round((500 + angle * 2000 / 360) * 1023 / 20000))
`,
  },

  module_rgb: {
    microbit: `def module_rgb(color):
    levels = {"WHITE": (1, 1, 1), "RED": (1, 0, 0), "GREEN": (0, 1, 0), "BLUE": (0, 0, 1)}
    r, g, b = levels.get(color, (0, 0, 0))
    pin13.write_digital(r)
    pin14.write_digital(g)
    pin12.write_digital(b)
`,
  },

  tube: {
    microbit: `_SEG = (0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F)


def tube_show(number):
    # TM1650 4-digit module on the I2C socket
    n = max(0, min(9999, int(number)))
    i2c.write(0x24, bytes([0x31]))
    for i, digit in enumerate((n // 1000, n // 100 % 10, n // 10 % 10, n % 10)):
        i2c.write(0x34 + i, bytes([_SEG[digit]]))
`,
  },

  memory: {
    microbit: `_memory = 0


def memory_set(value):
    global _memory
    _memory = value


def memory_add(value):
    global _memory
    _memory += value


def memory_get():
    return _memory
`,
  },

  brightest: {
    microbit: `_best_light = -1
_best_angle = 0


def keep_brightest(light, angle):
    global _best_light, _best_angle
    if light > _best_light:
        _best_light = light
        _best_angle = angle


def best_angle():
    return _best_angle
`,
  },

  // --- MakeCode-style pins: a servo or LED clipped straight onto P0, P1 or P2 with crocodile clips ---
  pinservo: {
    microbit: `def servo_write(pin, angle):
    # Like MakeCode's "servo write pin": 0-180 degrees is a 0.5-2.5 ms pulse every 20 ms
    angle = max(0, min(180, angle))
    pin.set_analog_period(20)
    pin.write_analog(round((500 + angle * 2000 / 180) * 1023 / 20000))


def servo_run(pin, speed):
    # A 360-degree servo: 90 degrees stands still, further away turns faster (MakeCode's servos.run)
    servo_write(pin, 90 + max(-100, min(100, speed)) * 0.9)


def servo_stop(pin):
    pin.write_digital(0)
`,
  },

  bargraph: {
    microbit: `def plot_bar_graph(value, high):
    # MakeCode's "plot bar graph": 15 steps from the bottom row up, from the middle out
    high = high if high > 0 else 1023
    v = abs(value) * 15 / high
    k = 0
    for y in range(4, -1, -1):
        for x in range(3):
            level = 9 if k <= v else 0
            display.set_pixel(2 - x, y, level)
            display.set_pixel(2 + x, y, level)
            k += 1
`,
  },

  radio: {
    microbit: `import radio

radio.on()


def radio_send_number(n):
    radio.send("n:" + str(n))


def radio_send_string(s):
    radio.send("s:" + s)
`,
  },

  mapping: {
    microbit: `def map_value(x, in_min, in_max, out_min, out_max):
    if in_max == in_min:
        return out_min
    return (x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min
`,
  },

  // The MakeCode way of running: "on start", every forever loop in turn, and event handlers checked during every
  // pause (wait_ms is replaced so a long pause does not miss a button or a radio message). Handlers do not nest.
  events: {
    microbit: `_handlers = []
_keys = set()
_forevers = []
_busy = False
_touch = {}
_bstate = [False, False]
_combo = False
_rx_number = 0
_rx_string = ""
_ml_last = "STILL"


def _on(key, handler):
    _handlers.append((key, handler))
    _keys.add(key)


def _events():
    global _combo, _rx_number, _rx_string, _ml_last
    found = set()
    if any(k.startswith("btn:") for k in _keys):
        # Like MakeCode, a button counts when it is let go; A+B counts once both are let go
        a, b = button_a.is_pressed(), button_b.is_pressed()
        if a and b:
            _combo = True
        for i, now in ((0, a), (1, b)):
            if _bstate[i] and not now and not _combo:
                found.add("btn:" + "AB"[i])
            _bstate[i] = now
        if _combo and not a and not b:
            _combo = False
            found.add("btn:AB")
    if any(k.startswith("gesture:") for k in _keys):
        for g in accelerometer.get_gestures():
            found.add("gesture:" + g)
    for name, pin in (("P0", pin0), ("P1", pin1), ("P2", pin2)):
        if "pin:" + name in _keys:
            now = pin.is_touched()
            if now and not _touch.get(name):
                found.add("pin:" + name)
            _touch[name] = now
    if "logo" in _keys:
        now = pin_logo.is_touched()
        if now and not _touch.get("LOGO"):
            found.add("logo")
        _touch["LOGO"] = now
    if "radio:n" in _keys or "radio:s" in _keys:
        msg = radio.receive()
        if msg and msg.startswith("n:"):
            v = float(msg[2:])
            _rx_number = int(v) if v == int(v) else v
            found.add("radio:n")
        elif msg and msg.startswith("s:"):
            _rx_string = msg[2:]
            found.add("radio:s")
    if any(k.startswith("ml:") for k in _keys):
        label = ml_label()
        if label != _ml_last:
            _ml_last = label
            found.add("ml:" + label)
    return found


def _poll():
    global _busy
    if _busy:
        return
    _busy = True
    try:
        found = _events()
        for key, handler in _handlers:
            if key in found:
                handler()
    finally:
        _busy = False


def wait_ms(ms):
    end = utime.ticks_add(utime.ticks_ms(), int(ms))
    while True:
        _poll()
        left = utime.ticks_diff(end, utime.ticks_ms())
        if left <= 0:
            break
        sleep(min(10, left))


def _run_forever():
    while True:
        for loop in _forevers:
            loop()
        wait_ms(20)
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
  snaplab_set_servo_angle: ["pca9685", "servo"],
  snaplab_set_dc_motor_speed: ["pca9685", "motors"],
  snaplab_drive_motors: ["pca9685", "motors"],
  snaplab_on_button_pressed: ["button"],
  snaplab_display_dashboard_value: ["dashboard"],
  snaplab_on_gamepad_key: ["browser"],
  snaplab_ai_hand_gesture_is: ["browser"],
  snaplab_ai_speech_contains: ["browser"],
  snaplab_map_value: ["mapping"],
  snaplab_show_number: ["display"],
  snaplab_show_icon: ["display"],
  snaplab_show_text: ["display"],
  snaplab_ml_label_is: ["ml"],
  snaplab_show_shifted_letter: ["display"],
  snaplab_read_tilt_x: ["accel"],
  snaplab_on_shake: ["accel"],
  snaplab_calibrate_compass: ["compass"],
  snaplab_read_compass_heading: ["compass"],
  snaplab_random_int: ["rand"],
  snaplab_read_sound_level: ["sound"],
  snaplab_on_logo_touched: ["logo"],
  snaplab_pir_detected: ["pir"],
  snaplab_ir_blocked: ["ir"],
  snaplab_rocker_is: ["rocker"],
  snaplab_module_button: ["module_button"],
  snaplab_module_light: ["module_light"],
  snaplab_servo360: ["servo360"],
  snaplab_wom_servo: ["wom_servo"],
  snaplab_module_ultrasonic_cm: ["module_ultrasonic"],
  snaplab_module_rgb: ["module_rgb"],
  snaplab_tube_show: ["tube"],
  snaplab_memory_set: ["memory"],
  snaplab_memory_add: ["memory"],
  snaplab_memory_get: ["memory"],
  snaplab_keep_brightest: ["brightest"],
  snaplab_best_angle: ["brightest"],
  snaplab_servo_write_pin: ["pinservo"],
  snaplab_servo_run_pin: ["pinservo"],
  snaplab_servo_stop_pin: ["pinservo"],
  snaplab_plot_bar_graph: ["bargraph"],
  snaplab_radio_set_group: ["radio"],
  snaplab_radio_send_number: ["radio"],
  snaplab_radio_send_string: ["radio"],
  snaplab_on_radio_number: ["radio", "events"],
  snaplab_on_radio_string: ["radio", "events"],
  snaplab_radio_received_number: ["radio", "events"],
  snaplab_on_ml_start: ["ml", "events"],
  snaplab_on_pin_pressed: ["events"],
  snaplab_on_gesture: ["events"],
  snaplab_on_logo_pressed: ["events"],
  snaplab_on_start: ["events"],
};

/** Blocks that only make sense inside a repeating program. */
export const LOOP_TRIGGERS = new Set([
  "snaplab_read_ultrasonic_cm", "snaplab_read_light", "snaplab_read_temp",
  "snaplab_on_button_pressed", "snaplab_on_gamepad_key", "snaplab_on_shake", "snaplab_on_logo_touched",
  "snaplab_read_tilt_x", "snaplab_read_compass_heading", "snaplab_read_sound_level",
  "snaplab_ai_hand_gesture_is", "snaplab_ai_speech_contains",
  "snaplab_pir_detected", "snaplab_ir_blocked", "snaplab_rocker_is", "snaplab_module_button",
  "snaplab_module_ultrasonic_cm", "snaplab_ml_label_is",
]);

/** Blocks that have no working implementation on a board yet. */
export const UNSUPPORTED: Record<Board, Set<string>> = {
  // The microphone and the touch logo only exist on the V2 board.
  v1: new Set(["snaplab_read_sound_level", "snaplab_on_logo_touched", "snaplab_on_logo_pressed", "snaplab_logo_is_pressed"]),
  v2: new Set<string>(),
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
