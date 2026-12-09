/** Vietnamese names of the LDraw parts the lessons use, for the list under each build step. Unknown codes show as the code. */
const PART_NAME_VI: Record<string, string> = {
  "3027": "Tấm đế 6×16",
  "3001": "Khối 2×4",
  "2456": "Khối 2×6",
  "3031": "Tấm 4×4",
  "3795": "Tấm 2×6",
  "3022": "Tấm 2×2",
  "3020": "Tấm 2×4",
};

export const partNameVi = (code: string): string => PART_NAME_VI[code] ?? `Chi tiết ${code}`;

/** The electronic parts (anchors), named for students. */
const ANCHOR_NAME_VI: Record<string, string> = {
  servo1: "Servo SG90",
  servo2: "Servo SG90 (số 2)",
  sonar: "Cảm biến siêu âm",
  board: "Mạch Super:bit + micro:bit",
};

export const anchorNameVi = (name: string): string => ANCHOR_NAME_VI[name] ?? name;
