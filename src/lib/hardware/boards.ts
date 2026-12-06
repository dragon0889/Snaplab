/** SnapLab lessons run on a BBC micro:bit: V1 for the early levels, V2 for the advanced ones. */
export type MicrobitBoard = "v1" | "v2";

export const BOARD_LABEL: Record<MicrobitBoard, string> = { v1: "micro:bit V1", v2: "micro:bit V2" };

/** What each version has built in; the lessons and the code generator check this before using a feature. */
export const BOARD_FEATURES: Record<MicrobitBoard, { speaker: boolean; microphone: boolean; touchLogo: boolean }> = {
  v1: { speaker: false, microphone: false, touchLogo: false },
  v2: { speaker: true, microphone: true, touchLogo: true },
};
