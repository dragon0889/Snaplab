/**
 * The micro:bit LED matrix is 5x5 and only red, so a traffic light cannot be shown with colours.
 * Each signal is a picture instead; the generated MicroPython uses the matching built-in `Image`.
 * Rows are written top to bottom, "1" = LED on.
 */
export type LedPattern = readonly [string, string, string, string, string];

export type Signal = "RED" | "GREEN" | "YELLOW" | "OFF";

export const SIGNAL_PATTERN: Record<Signal, LedPattern> = {
  RED: ["10001", "01010", "00100", "01010", "10001"], // Image.NO: a cross, "dừng"
  GREEN: ["00100", "01110", "10101", "00100", "00100"], // Image.ARROW_N: an arrow, "đi"
  YELLOW: ["00000", "00100", "01010", "00100", "00000"], // Image.DIAMOND_SMALL: a small diamond, "chậm lại"
  OFF: ["00000", "00000", "00000", "00000", "00000"],
};

/** What each picture means, in the words students use. */
export const SIGNAL_MEANING: Record<Signal, string> = {
  RED: "Dừng",
  GREEN: "Đi",
  YELLOW: "Chậm lại",
  OFF: "Tắt",
};

/** The `Image` constant of MicroPython for each signal (null: clear the display). */
export const SIGNAL_IMAGE: Record<Signal, string | null> = {
  RED: "Image.NO",
  GREEN: "Image.ARROW_N",
  YELLOW: "Image.DIAMOND_SMALL",
  OFF: null,
};

/** Pictures for the `snaplab_show_icon` block; the MicroPython `Image` is in `helpers.ts`. */
export const ICON_PATTERN: Record<string, LedPattern> = {
  HAPPY: ["00000", "01010", "00000", "10001", "01110"], // Image.HAPPY
  SAD: ["00000", "01010", "00000", "01110", "10001"], // Image.SAD
  CHECK: ["00000", "00001", "00010", "10100", "01000"], // Image.YES
  CROSS: SIGNAL_PATTERN.RED, // Image.NO
  ARROW_UP: SIGNAL_PATTERN.GREEN, // Image.ARROW_N
  // Pictures for the micro:bit course lessons (custom Image strings in the MicroPython helper).
  ROCK: ["00000", "01110", "01110", "01110", "00000"],
  PAPER: ["11111", "10001", "10001", "10001", "11111"],
  SCISSORS: ["10001", "01010", "00100", "01010", "10001"],
  SUN: ["10101", "01110", "11111", "01110", "10101"],
  MOON: ["00110", "01100", "01100", "01100", "00110"],
  HEART_SMALL: ["00000", "01010", "01110", "00100", "00000"],
  FISH_1: ["00000", "01100", "10111", "01100", "00000"],
  FISH_2: ["00000", "00110", "01111", "00110", "00000"],
  LAMP: ["11111", "11111", "11111", "11111", "11111"],
  BLANK: ["00000", "00000", "00000", "00000", "00000"],
  HEART: ["01010", "11111", "11111", "01110", "00100"],
  VOLCANO_1: ["00000", "00000", "00000", "00100", "01110"],
  VOLCANO_2: ["00000", "00000", "00100", "01110", "11111"],
  VOLCANO_3: ["00100", "01010", "00100", "01110", "11111"],
  VOLCANO_4: ["10101", "01010", "10101", "01110", "11111"],
  // MakeCode's built-in icons used by the "Các dự án" lessons (same shapes as IconNames.* / Image.*)
  SQUARE: ["11111", "10001", "10001", "10001", "11111"],
  SMALL_SQUARE: ["00000", "01110", "01010", "01110", "00000"],
  SMALL_DIAMOND: ["00000", "00100", "01010", "00100", "00000"],
  TRIANGLE: ["00000", "00100", "01010", "11111", "00000"],
  UMBRELLA: ["01110", "11111", "00100", "10100", "01100"],
  CHESSBOARD: ["01010", "10101", "01010", "10101", "01010"],
  STICK_FIGURE: ["00100", "11111", "00100", "01010", "10001"],
  SWORD: ["00100", "00100", "00100", "01110", "00100"],
};

/** Dice faces 1-6 as dots, so a number looks like a real die. */
export const DICE_PATTERN: Record<number, LedPattern> = {
  1: ["00000", "00000", "00100", "00000", "00000"],
  2: ["10000", "00000", "00000", "00000", "00001"],
  3: ["10000", "00000", "00100", "00000", "00001"],
  4: ["10001", "00000", "00000", "00000", "10001"],
  5: ["10001", "00000", "00100", "00000", "10001"],
  6: ["10001", "00000", "10001", "00000", "10001"],
};

/** The 5x5 font for text: letters A-Z, digits, "!" and a space. Lower case uses the same shapes. */
export const LETTER_PATTERN: Record<string, LedPattern> = {
  "0": ["01110", "10011", "10101", "11001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00110", "01000", "11111"],
  "3": ["11110", "00001", "01110", "00001", "11110"],
  "4": ["00110", "01010", "10010", "11111", "00010"],
  "5": ["11111", "10000", "11110", "00001", "11110"],
  "6": ["01110", "10000", "11110", "10001", "01110"],
  "7": ["11111", "00010", "00100", "01000", "01000"],
  "8": ["01110", "10001", "01110", "10001", "01110"],
  "9": ["01110", "10001", "01111", "00001", "01110"],
  A: ["01110", "10001", "11111", "10001", "10001"],
  B: ["11110", "10001", "11110", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "11110", "10000", "11111"],
  F: ["11111", "10000", "11110", "10000", "10000"],
  G: ["01111", "10000", "10011", "10001", "01111"],
  H: ["10001", "10001", "11111", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "11111"],
  J: ["00111", "00001", "00001", "10001", "01110"],
  K: ["10010", "10100", "11000", "10100", "10010"],
  L: ["10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001"],
  O: ["01110", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "11110", "10000", "10000"],
  Q: ["01110", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "11110", "10010", "10001"],
  S: ["01111", "10000", "01110", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10101", "11011", "10001"],
  X: ["10001", "01010", "00100", "01010", "10001"],
  Y: ["10001", "01010", "00100", "00100", "00100"],
  Z: ["11111", "00010", "00100", "01000", "11111"],
  "!": ["00100", "00100", "00100", "00000", "00100"],
  " ": ["00000", "00000", "00000", "00000", "00000"],
};

/** The micro:bit font has no accents, so "Nhàn" is shown (and sent to the board) as "Nhan". */
export function toLedText(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
}

export interface LedDisplayValue {
  /** "leds" = a picture drawn LED by LED: `value` is 25 characters of "0"/"1", row by row. */
  kind: "none" | "number" | "icon" | "text" | "leds";
  value: string | number;
}

/** The 5x5 picture for what the program put on the LED matrix; null when it is not a picture (long text, big numbers). */
export function displayPattern(display: LedDisplayValue): LedPattern | null {
  if (display.kind === "leds") {
    const bits = String(display.value).padEnd(25, "0");
    return [0, 1, 2, 3, 4].map((r) => bits.slice(r * 5, r * 5 + 5)) as unknown as LedPattern;
  }
  if (display.kind === "icon") return ICON_PATTERN[String(display.value)] ?? null;
  if (display.kind === "number") return DICE_PATTERN[Number(display.value)] ?? null;
  if (display.kind === "text") return LETTER_PATTERN[String(display.value).toUpperCase()] ?? null;
  return null;
}
