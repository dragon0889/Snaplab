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
