import type { HardwareComponentType, LessonConfig, PortMapping, WinCondition } from './curriculum';
import type { MicrobitBoard } from '@/lib/hardware/boards';

/** Level titles of the micro:bit course, after the five levels of the roadmap. */
export const COURSE_LEVEL_TITLE: Record<LessonConfig['level'], string> = {
  1: 'Cấp độ 1: Nhập môn MakeCode',
  2: 'Cấp độ 2: Cơ bản mở rộng',
  3: 'Cấp độ 3: Nhập môn AI',
  4: 'Cấp độ 4: Trung cấp, tư duy máy tính và an ninh mạng',
  5: 'Cấp độ 5: Nâng cao, AI và dự án thực tế',
};

/** The level a course lesson belongs to, by its number in the course. */
export const courseLevelOf = (n: number): LessonConfig['level'] => (n <= 11 ? 1 : n <= 21 ? 2 : n <= 24 ? 3 : n <= 30 ? 4 : 5);

const onboard = (component: HardwareComponentType, labelVi: string): PortMapping => ({
  port: 'ONBOARD',
  component,
  labelVi,
  cableType: 'Built-in',
  pinInfo: { microbit: component === 'onboard_led_matrix' ? '5x5 LED' : 'Không cần nối' },
});

/** The parts that are already on the board, with a ready-made Vietnamese label each. */
export const PARTS = {
  led: (what: string) => onboard('onboard_led_matrix', `Ma trận LED 5×5: ${what}`),
  buttons: (what: string) => onboard('onboard_button', `Nút A và nút B: ${what}`),
  accel: (what: string) => onboard('onboard_accel', `Gia tốc kế: có sẵn trong micro:bit, ${what}`),
  light: (what: string) => onboard('onboard_light', `Cảm biến ánh sáng: có sẵn, ${what}`),
  temp: (what: string) => onboard('light_temp_combo', `Cảm biến nhiệt độ: có sẵn trong chip micro:bit, ${what}`),
  buzzer: (what: string) => onboard('onboard_buzzer', `Loa: có sẵn trên micro:bit V2, ${what}`),
};

export interface CourseDef {
  n: number;
  board?: MicrobitBoard;
  titleVi: string;
  subtitleVi: string;
  minutes: number;
  concepts: string[];
  hardware: PortMapping[];
  blocks: string[];
  win: WinCondition;
  greeting: string;
  /** What the tutor must guide the student towards, without giving the answer. */
  guide: string;
  mistakes: { conditionCode: string; hintVi: string }[];
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Builds a full LessonConfig for the micro:bit course from the short description of one lesson. */
export function course(def: CourseDef): LessonConfig {
  const level = courseLevelOf(def.n);
  return {
    id: `course-${pad(def.n)}`,
    lessonNumber: def.n,
    kit: 'microbit-course',
    board: def.board ?? (level >= 3 ? 'v2' : 'v1'),
    level,
    levelTitleVi: COURSE_LEVEL_TITLE[level],
    titleVi: def.titleVi,
    subtitleVi: def.subtitleVi,
    estimatedMinutes: def.minutes,
    steamConceptsVi: def.concepts,
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: def.hardware,
    defaultBlocklyBlocks: def.blocks,
    winCondition: def.win,
    aiTutor: {
      initialGreetingVi: def.greeting,
      socraticSystemPrompt: `Bạn là Gia sư AI SnapLab hướng dẫn Bài ${def.n}: ${def.titleVi}. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh và không nói đáp án. ${def.guide}`,
      commonMistakes: def.mistakes,
    },
  };
}

/** Shortcut for a win condition that reads a number the simulation reports under the metric's own name. */
export const atLeast = (metric: string, target: number, descriptionVi: string): WinCondition => ({
  type: 'hardware_telemetry',
  descriptionVi,
  targetMetric: metric,
  operator: '>=',
  targetValue: target,
});

/** Shortcut for an ordered checklist of events the simulation reports. */
export const inOrder = (metric: string, tokens: string[], descriptionVi: string): WinCondition => ({
  type: 'sequence_complete',
  descriptionVi,
  targetMetric: metric,
  operator: 'sequence',
  targetValue: tokens,
});
