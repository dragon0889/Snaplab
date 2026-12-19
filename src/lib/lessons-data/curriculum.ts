/**
 * SnapLab Interactive STEAM Curriculum Configuration
 * Covers the SnapLab lessons across 4 progressive levels.
 * Hardware compatibility: SnapLab PH2.0 Shield (BBC micro:bit: V1 for levels 1-2, V2 for levels 3-4)
 */

import type { ArenaId, Pose } from '@/lib/rover/types';
import type { KitId } from '@/lib/lessons-data/kits';
import type { MicrobitBoard } from '@/lib/hardware/boards';
import { MICROBIT_COURSE } from '@/lib/lessons-data/microbit-course';
import { MICROBIT_PROJECTS } from '@/lib/lessons-data/microbit-projects';
import { renumberByTab } from '@/lib/lessons-data/numbering';

export type { KitId };

export type HardwarePortType =
  | 'PH2.0-1'
  | 'PH2.0-2'
  | 'PH2.0-3'
  | 'PH2.0-4'
  | 'SERVO-1'
  | 'SERVO-2'
  | 'MOTOR-A'
  | 'MOTOR-B'
  | 'ONBOARD'
  | 'WEBCAM'
  | 'MIC'
  | WomPortType
  | EdgePortType;

/** Sockets of the Yahboom "World of Module" sensor expansion board, named after the pins they reach. */
export type WomPortType = 'WOM-P0' | 'WOM-P2' | 'WOM-P2P3' | 'WOM-P10' | 'WOM-RGB' | 'WOM-I2C' | 'WOM-SERVO-P1' | 'WOM-SERVO-P2';

/** The big rings on the micro:bit's own edge, reached with crocodile clips (the MakeCode projects: servo, foil, nails, LEDs). */
export type EdgePortType = 'EDGE-P0' | 'EDGE-P1' | 'EDGE-P2';

export type HardwareComponentType =
  | 'ultrasonic_hcsr04p'
  | 'light_temp_combo'
  | 'servo_sg90'
  | 'dc_motor_tt'
  | 'onboard_rgb'
  | 'onboard_light'
  | 'onboard_buzzer'
  | 'onboard_button'
  | 'onboard_accel'
  | 'onboard_compass'
  | 'onboard_mic'
  | 'onboard_touch_logo'
  | 'onboard_led_matrix'
  | 'pir_motion'
  | 'ir_obstacle'
  | 'joystick'
  | 'button_module'
  | 'light_module'
  | 'rgb_module'
  | 'tube_4digit'
  | 'servo_360'
  | 'browser_webcam_hand'
  | 'browser_mic_speech'
  | 'foil_touch'
  | 'nail_probe'
  | 'led_red'
  | 'onboard_radio';

export interface PortMapping {
  port: HardwarePortType;
  component: HardwareComponentType;
  labelVi: string;
  cableType: 'PH2.0-4Pin' | 'Servo-3Pin' | 'Motor-2Pin' | 'Built-in' | 'Browser-Media' | 'Croc-Clip';
  /** Pins on the lesson's micro:bit (see `board`). */
  pinInfo: {
    microbit: string;
  };
}

export type SimulationType =
  | 'ui-motion'
  | 'canvas-wave'
  | 'svg-sonar'
  | 'matter-2d'
  | 'r3f-3d'
  | 'ai-vision'
  | 'ai-speech'
  | 'rover-arena';

/** An extra requirement next to the main win condition (e.g. a metric only the simulator can measure). */
export interface SecondaryWinCondition {
  targetMetric: string;
  operator: '>' | '>=' | '<' | '==' | 'between';
  targetValue: number | [number, number];
  /** `sim-only`: real boards cannot report this metric, so it is skipped when the frames come from hardware. */
  measurable: 'both' | 'sim-only';
}

export interface WinCondition {
  type:
    | 'sensor_threshold'
    | 'servo_angle'
    | 'sequence_complete'
    | 'hardware_telemetry'
    | 'ai_intent_match';
  descriptionVi: string;
  targetMetric: string;
  operator: '>' | '>=' | '<' | '==' | 'between' | 'sequence';
  targetValue: number | [number, number] | string[];
  holdDurationMs?: number;
  secondary?: SecondaryWinCondition;
}

/** Setup of a Rover Arena lesson (`simulationType: 'rover-arena'`). Lengths are in cm. */
export interface RoverLessonConfig {
  arena: ArenaId;
  /** Overrides the arena's default start pose. */
  start?: Pose;
  showSonarBeam: boolean;
  /** The ultrasonic head sits on SERVO-1 and can be turned by the program. */
  sensorOnServo: boolean;
  /** Draw the arena's goal zones (default true). */
  showGoals?: boolean;
  /** Parking window as distances [min, max] between the nose sensor and the wall: drawn as a painted line. */
  parkWindowCm?: [number, number];
}

export interface CommonMistakeHint {
  conditionCode: string;
  hintVi: string;
}

export interface AiTutorConfig {
  socraticSystemPrompt: string;
  initialGreetingVi: string;
  commonMistakes: CommonMistakeHint[];
}

/** A packed LDraw model for the "Lắp 3D" step (see docs/ldraw-pipeline.md). Both URLs are served from `public/`. */
export interface AssemblyConfig {
  /** e.g. "/models/lesson-05.mpd" */
  model: string;
  /** e.g. "/models/lesson-05.steps.json" (its `stepCount` must equal `legoStepCount`) */
  steps: string;
}

export interface LessonConfig {
  id: string;
  lessonNumber: number;
  /** The hardware kit the lesson is built for. Lessons 1-20 are "snaplab"; Super Kit lessons stay hidden unless NEXT_PUBLIC_ENABLE_SUPERKIT=1. */
  kit: KitId;
  /** The micro:bit the lesson is built for: V1 for levels 1-2, V2 for levels 3-4 (and for lessons that need the speaker). */
  board: MicrobitBoard;
  /**
   * A lesson whose wiring, programming and simulation do not exist yet: those steps show "Sắp có" and can never be ticked.
   * Remove the flag once the lesson is real.
   */
  draft?: boolean;
  level: 1 | 2 | 3 | 4 | 5;
  levelTitleVi: string;
  titleVi: string;
  subtitleVi: string;
  estimatedMinutes: number;
  steamConceptsVi: string[];
  simulationType: SimulationType;
  /** Required when `simulationType` is `'rover-arena'`: rover lessons are data, they have no `LessonXXSim.tsx`. */
  rover?: RoverLessonConfig;
  requiresLegoAssembly: boolean;
  legoStepCount?: number;
  /** Present once the lesson has an LDraw build model; until then the 3D step is "coming soon". */
  assembly?: AssemblyConfig;
  /**
   * The maker's building manual this lesson follows (a folder under public/manuals, made by tools/manual-kit/publish.mjs),
   * e.g. 'pretty-car'. Its stepCount must equal `legoStepCount`. Takes precedence over `assembly`.
   */
  manual?: string;
  hardwarePorts: PortMapping[];
  defaultBlocklyBlocks: string[];
  winCondition: WinCondition;
  aiTutor: AiTutorConfig;
}

/**
 * Ports of the Yahboom Super:bit board. The ids are internal names; PH2.0-2..4 are not used by any lesson.
 */
export const SNAPLAB_PORT_REFERENCE: Record<
  Exclude<HardwarePortType, 'ONBOARD' | 'WEBCAM' | 'MIC' | WomPortType | EdgePortType>,
  { labelVi: string; microbitPins: string; voltage: string }
> = {
  'PH2.0-1': {
    labelVi: 'Cổng Cảm biến 1 (Digital/Ultrasonic)',
    microbitPins: 'P1 (Trig), P2 (Echo)',
    voltage: '3.3V',
  },
  'PH2.0-2': {
    labelVi: 'Cổng Cảm biến 2 (Analog/DHT)',
    microbitPins: 'P2 (Analog), P8 (Digital)',
    voltage: '3.3V',
  },
  'PH2.0-3': {
    labelVi: 'Cổng Cảm biến Mở rộng 3',
    microbitPins: 'P13, P14',
    voltage: '3.3V',
  },
  'PH2.0-4': {
    labelVi: 'Cổng Giao tiếp I2C (OLED/Mở rộng)',
    microbitPins: 'P20 (SDA), P19 (SCL)',
    voltage: '3.3V',
  },
  'SERVO-1': {
    labelVi: 'Cổng Động cơ Servo 1 (PWM)',
    microbitPins: 'S1 (PCA9685 kênh 0)',
    voltage: '5V',
  },
  'SERVO-2': {
    labelVi: 'Cổng Động cơ Servo 2 (PWM)',
    microbitPins: 'S2 (PCA9685 kênh 1)',
    voltage: '5V',
  },
  'MOTOR-A': {
    labelVi: 'Cổng Động cơ DC Trái (Super:bit)',
    microbitPins: 'M1 (PCA9685 kênh 8–9)',
    voltage: '3.7V–5V',
  },
  'MOTOR-B': {
    labelVi: 'Cổng Động cơ DC Phải (Super:bit)',
    microbitPins: 'M3 (PCA9685 kênh 12–13)',
    voltage: '3.7V–5V',
  },
};

export const WOM_PORT_REFERENCE: Record<WomPortType, { short: string; microbitPins: string; voltage: string }> = {
  'WOM-P0': { short: 'P0·P1', microbitPins: 'P0 (tín hiệu)', voltage: '3.3V' },
  'WOM-P2': { short: 'P2·P3', microbitPins: 'P2 (tín hiệu)', voltage: '3.3V' },
  'WOM-P2P3': { short: 'P2·P3', microbitPins: 'P2 (trục X), P3 (trục Y)', voltage: '3.3V' },
  'WOM-P10': { short: 'P10·P11', microbitPins: 'P10 (tín hiệu)', voltage: '3.3V' },
  'WOM-RGB': { short: 'RGB', microbitPins: 'P13 (đỏ), P14 (xanh lá), P12 (xanh dương)', voltage: '3.3V' },
  'WOM-I2C': { short: 'IIC', microbitPins: 'P19 (SCL), P20 (SDA)', voltage: '3.3V' },
  'WOM-SERVO-P1': { short: 'Servo P1', microbitPins: 'P1', voltage: '5V' },
  'WOM-SERVO-P2': { short: 'Servo P2', microbitPins: 'P2', voltage: '5V' },
};

export const EDGE_PORT_REFERENCE: Record<EdgePortType, { short: string; microbitPins: string; voltage: string }> = {
  'EDGE-P0': { short: 'P0', microbitPins: 'Vòng P0', voltage: '3V' },
  'EDGE-P1': { short: 'P1', microbitPins: 'Vòng P1', voltage: '3V' },
  'EDGE-P2': { short: 'P2', microbitPins: 'Vòng P2', voltage: '3V' },
};

/**
 * Complete 17-Lesson SnapLab Curriculum
 */
const RAW_CURRICULUM: LessonConfig[] = [
  // =========================================================================
  // LEVEL 1: LÀM QUEN TÍN HIỆU & CẢM BIẾN (KHÔNG CẦN LẮP RÁP CƠ KHÍ)
  // =========================================================================
  {
    id: 'lesson-01',
    lessonNumber: 1,
    kit: 'snaplab',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Làm quen Tín hiệu & Cảm biến',
    titleVi: 'Đèn tín hiệu giao thông thông minh',
    subtitleVi: 'Điều khiển nhịp điệu đèn LED và còi báo cho ngã tư an toàn',
    estimatedMinutes: 15,
    steamConceptsVi: ['Tư duy tuần tự (Sequential Logic)', 'Đo lường thời gian (Delay)', 'Tín hiệu thị giác & âm thanh'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'ONBOARD',
        component: 'onboard_rgb',
        labelVi: 'Đèn tín hiệu: ma trận LED 5×5 của micro:bit. Mạch chỉ có đèn đỏ nên mỗi màu là một hình: ✕ dừng, ↑ đi, ◇ chậm lại',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_buzzer',
        labelVi: 'Còi báo: có sẵn trên mạch Super:bit',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_set_rgb', 'snaplab_wait_seconds', 'snaplab_play_beep', 'controls_repeat_ext'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Hoàn thành đúng chu kỳ: Đỏ ✕ (5s) -> Xanh ↑ (5s) kèm 3 tiếng bíp đếm ngược -> Vàng ◇ (2s).',
      targetMetric: 'traffic_light_sequence',
      operator: 'sequence',
      targetValue: ['RED_5S', 'GREEN_5S_BEEP', 'YELLOW_2S'],
    },
    aiTutor: {
      initialGreetingVi: 'Chào nhà sáng chế! Hãy thử kéo thanh trượt trên ngã tư ảo để xem điều gì xảy ra nếu đèn Đỏ bật quá ngắn nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI của SnapLab hướng dẫn học sinh 7-14 tuổi làm Bài 1: Đèn tín hiệu giao thông. Chỉ gợi mở bằng tiếng Việt ngắn gọn (tối đa 2 câu), không viết hộ code. Nếu học sinh quên khối Chờ (Wait) hoặc bật 2 màu cùng lúc, hãy hỏi về hậu quả thực tế tại ngã tư.',
      commonMistakes: [
        {
          conditionCode: 'MISSING_WAIT',
          hintVi: 'Đèn đổi màu nhanh quá mắt người không kịp nhìn thấy! Con thiếu khối lệnh gì giữa các lần đổi màu đèn?',
        },
        {
          conditionCode: 'WRONG_ORDER',
          hintVi: 'Sau đèn Xanh thì xe cần đèn màu gì để giảm tốc độ trước khi dừng hẳn nhỉ?',
        },
      ],
    },
  },
  {
    id: 'lesson-02',
    lessonNumber: 2,
    kit: 'snaplab',
    board: 'v2',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Làm quen Tín hiệu & Cảm biến',
    titleVi: 'Nhạc cụ ánh sáng (Theremin Mini)',
    subtitleVi: 'Chơi nhạc không cần chạm phím bằng cách vẫy tay qua cảm biến ánh sáng',
    estimatedMinutes: 20,
    steamConceptsVi: ['Tần số sóng âm (Hz)', 'Giá trị Analog (0–1023)', 'Phép ánh xạ tuyến tính (Map)'],
    simulationType: 'canvas-wave',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'ONBOARD',
        component: 'onboard_light',
        labelVi: 'Cảm biến ánh sáng: chính ma trận LED 5×5 của micro:bit',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_buzzer',
        labelVi: 'Loa phát nốt nhạc: có sẵn trên micro:bit V2',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_light', 'snaplab_map_value', 'snaplab_play_tone_hz'],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Thay đổi độ sáng qua cảm biến để phát ra ít nhất 4 tần số âm thanh khác nhau trong khoảng 262Hz – 523Hz.',
      targetMetric: 'distinct_tones_played',
      operator: '>=',
      targetValue: 4,
    },
    aiTutor: {
      initialGreetingVi: 'Thử kéo bàn tay ảo che bóng đèn trên màn hình xem biểu đồ sóng âm thay đổi thế nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 2: Nhạc cụ ánh sáng. Giải thích trực quan mối liên hệ giữa độ sáng (0-1000) và tần số âm thanh (262Hz Đô đến 523Hz Đố). Tuyệt đối không đưa đáp án trực tiếp.',
      commonMistakes: [
        {
          conditionCode: 'NO_LOOP',
          hintVi: 'Nhạc cụ chỉ kêu đúng 1 tiếng rồi im lặng! Con cần đặt khối phát âm thanh vào trong vòng lặp nào để nó nghe tay con liên tục?',
        },
        {
          conditionCode: 'RAW_LIGHT_TO_HZ',
          hintVi: 'Khi trời tối giá trị ánh sáng bằng 0, loa sẽ không kêu được! Làm sao để biến khoảng 0–1000 thành khoảng tần số 262–523Hz?',
        },
      ],
    },
  },
  {
    id: 'lesson-03',
    lessonNumber: 3,
    kit: 'snaplab',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Làm quen Tín hiệu & Cảm biến',
    titleVi: 'Trạm cảnh báo nhiệt độ thông minh',
    subtitleVi: 'Giám sát nhiệt độ phòng học và tự động báo động khi trời quá nóng',
    estimatedMinutes: 20,
    steamConceptsVi: ['Cấu trúc rẽ nhánh (If / Else)', 'Ngưỡng an toàn nhiệt độ (°C)', 'Hệ thống cảnh báo tự động'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'ONBOARD',
        component: 'light_temp_combo',
        labelVi: 'Cảm biến nhiệt độ: có sẵn trong chip micro:bit',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Built-in' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_rgb',
        labelVi: 'Đèn tín hiệu: ma trận LED 5×5 (✕ nóng, ↑ ổn)',
        cableType: 'Built-in',
        pinInfo: { microbit: '5x5 LED' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_buzzer',
        labelVi: 'Còi Buzzer cảnh báo',
        cableType: 'Built-in',
        pinInfo: { microbit: 'P0' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_temp', 'controls_if', 'logic_compare', 'snaplab_set_rgb', 'snaplab_play_beep'],
    winCondition: {
      type: 'sensor_threshold',
      descriptionVi: 'Khi nhiệt độ > 32°C đèn hiện ✕ (Đỏ) và kêu bíp; khi <= 32°C đèn hiện ↑ (Xanh) và tắt còi.',
      targetMetric: 'temp_alarm_verified',
      operator: '==',
      targetValue: 1,
    },
    aiTutor: {
      initialGreetingVi: 'Kéo thanh nhiệt kế ảo lên mức 38°C thử xem trạm cảnh báo của con đã biết kêu cứu chưa nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 3: Trạm cảnh báo nhiệt độ. Hỗ trợ học sinh hiểu cấu trúc Nếu... Thì... Ngược lại (If/Else). Gợi mở ngắn gọn bằng tiếng Việt.',
      commonMistakes: [
        {
          conditionCode: 'INVERTED_OPERATOR',
          hintVi: 'Nhiệt độ đang là 36°C nhưng đèn vẫn xanh! Con hãy nhìn kỹ xem mình đang dùng dấu lớn hơn (>) hay nhỏ hơn (<) nhé.',
        },
        {
          conditionCode: 'MISSING_ELSE',
          hintVi: 'Khi nhiệt độ giảm xuống mát mẻ rồi nhưng đèn Đỏ vẫn sáng mãi! Con cần thêm nhánh "Ngược lại" để làm gì?',
        },
      ],
    },
  },
  {
    id: 'lesson-04',
    lessonNumber: 4,
    kit: 'snaplab',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Làm quen Tín hiệu & Cảm biến',
    titleVi: 'Thước đo siêu âm kỹ thuật số',
    subtitleVi: 'Khám phá cách loài dơi định vị bằng sóng âm để đo khoảng cách không chạm',
    estimatedMinutes: 25,
    steamConceptsVi: ['Phản xạ sóng siêu âm', 'Công thức quãng đường d = (v × t) / 2', 'Hiển thị dữ liệu thời gian thực'],
    simulationType: 'svg-sonar',
    requiresLegoAssembly: true,
    legoStepCount: 7,
    manual: 'ultrasonic-handheld-rangefinder',
    hardwarePorts: [
      {
        port: 'PH2.0-1',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Cảm biến Siêu âm HC-SR04P (3.3V)',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'P1 (Trig), P2 (Echo)' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_ultrasonic_cm', 'snaplab_display_dashboard_value', 'controls_whileUntil'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Đặt vật cản trước cảm biến siêu âm để đo chính xác lần lượt 3 mốc khoảng cách: 10cm, 20cm và 30cm (±1cm).',
      targetMetric: 'ultrasonic_milestones',
      operator: 'sequence',
      targetValue: ['10CM_OK', '20CM_OK', '30CM_OK'],
    },
    aiTutor: {
      initialGreetingVi: 'Thử kéo khối hộp trên màn hình lại gần mắt cảm biến và quan sát tia sóng siêu âm dội ngược lại nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 4: Thước đo siêu âm. Giải thích tại sao phải chia đôi thời gian sóng đi và về. Dùng câu hỏi gợi mở bằng tiếng Việt.',
      commonMistakes: [
        {
          conditionCode: 'WRONG_PORT',
          hintVi: 'Cảm biến siêu âm có hai dây tín hiệu TRIG và ECHO. Con so lại xem mỗi dây đang cắm đúng chân ghi trên sơ đồ chưa nhé?',
        },
        {
          conditionCode: 'OUT_OF_RANGE',
          hintVi: 'Nếu đặt tay sát rạt dưới 2cm, hai mắt siêu âm bị "mù" điểm gần. Con thử lùi tay ra xa khoảng 10cm xem sao!',
        },
      ],
    },
  },

  // =========================================================================
  // LEVEL 2: CƠ KHÍ CHUYỂN ĐỘNG VỚI LEGO TECHNIC & SERVO
  // =========================================================================
  {
    id: 'lesson-05',
    lessonNumber: 5,
    kit: 'snaplab',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Trạm thu phí không dừng (Smart Barrier)',
    subtitleVi: 'Lắp ráp thanh chắn khối lắp ghép tự động mở khi phát hiện xe tiến lại gần',
    estimatedMinutes: 30,
    steamConceptsVi: ['Góc quay động cơ Servo (0°–180°)', 'Cảm biến tiệm cận', 'Lắp ráp khớp nối ngàm 3D'],
    simulationType: 'matter-2d',
    requiresLegoAssembly: true,
    legoStepCount: 23,
    manual: 'auto-door',
    hardwarePorts: [
      {
        port: 'PH2.0-1',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Cảm biến Siêu âm phát hiện xe',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'P1 (Trig), P2 (Echo)' },
      },
      {
        port: 'SERVO-1',
        component: 'servo_sg90',
        labelVi: 'Động cơ Servo nâng/hạ thanh chắn',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'S1' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_buzzer',
        labelVi: 'Còi báo hiệu mở cổng',
        cableType: 'Built-in',
        pinInfo: { microbit: 'P0' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_ultrasonic_cm', 'controls_if', 'snaplab_set_servo_angle', 'snaplab_wait_seconds'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Khi khoảng cách < 15cm, thanh chắn mở góc 90°, đợi 3 giây cho xe qua rồi hạ về 0°.',
      targetMetric: 'barrier_cycle',
      operator: 'sequence',
      targetValue: ['DETECT_CAR_LT_15', 'SERVO_90', 'WAIT_3S', 'SERVO_0'],
    },
    aiTutor: {
      initialGreetingVi: 'Chào kỹ sư! Hãy xoay mô hình 3D bên trái để xem cách gắn ngàm Servo vào thanh dầm trước khi nạp code nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 5: Trạm thu phí không dừng. Giúp học sinh tự phát hiện lỗi thiếu thời gian chờ (Wait) hoặc góc quay ngược chiều. Ngắn gọn, khích lệ.',
      commonMistakes: [
        {
          conditionCode: 'NO_WAIT_BEFORE_CLOSE',
          hintVi: 'Thanh chắn vừa mở lên đã sập xuống ngay làm kẹt xe rồi! Con cần thêm khối lệnh gì để barie giữ mở trong 3 giây?',
        },
        {
          conditionCode: 'SERVO_REVERSE',
          hintVi: 'Thanh chắn đang chúi xuống đất thay vì dựng đứng lên! Con thử đổi góc mở từ 0° sang 90° (hoặc ngược lại) xem sao.',
        },
      ],
    },
  },
  {
    id: 'lesson-06',
    lessonNumber: 6,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Thùng rác thông minh tự mở nắp',
    subtitleVi: 'Ứng dụng cơ cấu tay đòn khối lắp ghép và chuyển động mượt (Easing) không gây tiếng ồn',
    estimatedMinutes: 30,
    steamConceptsVi: ['Cơ cấu tay đòn (Lever Mechanism)', 'Chuyển động mượt (Easing Loop)', 'Tự động hóa vệ sinh'],
    simulationType: 'matter-2d',
    requiresLegoAssembly: true,
    legoStepCount: 22,
    manual: 'wom-flying-penguin',
    hardwarePorts: [
      {
        port: 'WOM-P2P3',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Cảm biến siêu âm nhận diện bàn tay',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'Trig → P2, Echo → P3' },
      },
      {
        port: 'WOM-SERVO-P1',
        component: 'servo_360',
        labelVi: 'Servo đẩy thanh truyền nắp thùng',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P1' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_module_ultrasonic_cm', 'controls_for', 'snaplab_wom_servo', 'snaplab_wait_ms'],
    winCondition: {
      type: 'servo_angle',
      descriptionVi: 'Mở nắp êm ái bằng vòng lặp tăng dần góc Servo từ 0° đến 85° (mỗi bước tăng 5°).',
      targetMetric: 'smooth_servo_steps',
      operator: '>=',
      targetValue: 10,
    },
    aiTutor: {
      initialGreetingVi: 'Thử đổi vị trí chốt cắm trên thanh tay đòn trong mô phỏng 2D để xem lỗ nào giúp nắp mở rộng nhất nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 6: Thùng rác thông minh. Gợi mở về nguyên lý cánh tay đòn và cách dùng vòng lặp đếm biến góc để Servo quay êm.',
      commonMistakes: [
        {
          conditionCode: 'INSTANT_JUMP',
          hintVi: 'Cho Servo nhảy thẳng từ 0° lên 85° làm nắp bật mạnh quá! Làm thế nào để chia 85° thành nhiều bước nhỏ 5° một lần?',
        },
      ],
    },
  },
  {
    id: 'lesson-07',
    lessonNumber: 7,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Cánh tay Robot gắp vật 2 bậc tự do',
    subtitleVi: 'Điều khiển đồng bộ 2 động cơ Servo và truyền động bánh răng kẹp đồ vật',
    estimatedMinutes: 35,
    steamConceptsVi: ['Bậc tự do (Degrees of Freedom)', 'Truyền động bánh răng đối xứng', 'Đồng bộ bản sao số (Digital Twin)'],
    simulationType: 'r3f-3d',
    requiresLegoAssembly: true,
    legoStepCount: 24,
    manual: 'wom-ufo-catcher',
    hardwarePorts: [
      {
        port: 'WOM-SERVO-P1',
        component: 'servo_360',
        labelVi: 'Servo P1: xoay thân cánh tay trái/phải',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P1' },
      },
      {
        port: 'WOM-SERVO-P2',
        component: 'servo_360',
        labelVi: 'Servo P2: đóng/mở ngàm kẹp bánh răng',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P2' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_wom_servo', 'snaplab_wait_seconds', 'controls_repeat_ext'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Thực hiện chuỗi gắp tự động: Xoay đế 30° -> Đóng kẹp 120° -> Xoay đế 150° -> Mở kẹp 40°.',
      targetMetric: 'robot_arm_pick_place',
      operator: 'sequence',
      targetValue: ['BASE_30', 'GRIP_120', 'BASE_150', 'GRIP_40'],
    },
    aiTutor: {
      initialGreetingVi: 'Hãy kéo 2 thanh trượt góc quay trên mô hình 3D để tìm xem góc bao nhiêu độ thì hai càng kẹp khép chặt vừa khít khối gạch nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 7: Cánh tay Robot 2 bậc tự do. Hướng dẫn học sinh phân biệt servo chân P1 (xoay đế) và servo chân P2 (kẹp vật) và thứ tự thao tác gắp.',
      commonMistakes: [
        {
          conditionCode: 'OPEN_BEFORE_MOVE_COMPLETE',
          hintVi: 'Cánh tay đã nhả kẹp trước khi xoay tới vị trí thả! Con kiểm tra lại thứ tự các bước xoay đế và mở kẹp nhé.',
        },
      ],
    },
  },
  {
    id: 'lesson-08',
    lessonNumber: 8,
    kit: 'snaplab',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Quạt thông minh tự điều tốc & Đảo gió',
    subtitleVi: 'Điều khiển tốc độ cánh quạt theo nhiệt độ phòng bằng xung PWM',
    estimatedMinutes: 35,
    steamConceptsVi: ['Điều chế độ rộng xung (PWM 0–255)', 'Lập trình đa nhiệm không chặn (Non-blocking)', 'Chuyển đổi năng lượng'],
    simulationType: 'canvas-wave',
    requiresLegoAssembly: true,
    legoStepCount: 13,
    manual: 'oscillating-fan',
    hardwarePorts: [
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ DC gắn cánh quạt khối lắp ghép',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'SERVO-1',
        component: 'servo_sg90',
        labelVi: 'Servo 1: Cổ quạt xoay đảo gió',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'S1' },
      },
      {
        port: 'ONBOARD',
        component: 'light_temp_combo',
        labelVi: 'Cảm biến nhiệt độ: có sẵn trong chip micro:bit',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Built-in' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_temp', 'snaplab_map_value', 'snaplab_set_dc_motor_speed', 'snaplab_set_servo_angle'],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Tốc độ Motor DC tự điều chỉnh trong khoảng PWM 100–255 theo nhiệt độ, đồng thời Servo đảo góc qua lại.',
      targetMetric: 'smart_fan_active',
      operator: '==',
      targetValue: 1,
    },
    aiTutor: {
      initialGreetingVi: 'Thử kéo thanh trượt công suất PWM từ 0 lên 255 để quan sát tốc độ luồng gió trên màn hình nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 8: Quạt thông minh. Giải thích khái niệm PWM (0 là dừng, 255 là tối đa) và gợi ý tránh dùng lệnh Wait quá lâu làm đơ cảm biến.',
      commonMistakes: [
        {
          conditionCode: 'PWM_TOO_LOW',
          hintVi: 'Công suất dưới 80 khiến động cơ DC không đủ lực thắng ma sát để bắt đầu quay! Con thử đặt mức tối thiểu từ 100 nhé.',
        },
      ],
    },
  },
  {
    id: 'lesson-09',
    lessonNumber: 9,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Rèm cửa tự động đón nắng',
    subtitleVi: 'Khuếch đại góc quay bằng hệ bánh răng khối lắp ghép tỷ số truyền 1:5',
    estimatedMinutes: 35,
    steamConceptsVi: ['Tỷ số truyền bánh răng (Gear Ratio)', 'Mô-men xoắn & Tốc độ góc', 'Tiết kiệm năng lượng nhà thông minh'],
    simulationType: 'matter-2d',
    requiresLegoAssembly: true,
    legoStepCount: 20,
    manual: 'wom-sunflower',
    hardwarePorts: [
      {
        port: 'WOM-P2',
        component: 'light_module',
        labelVi: 'Cảm biến ánh sáng rời (đặt bên cửa sổ)',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'OUT → P2' },
      },
      {
        port: 'WOM-SERVO-P1',
        component: 'servo_360',
        labelVi: 'Servo gắn bánh răng chủ động kéo rèm',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P1' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_module_light', 'controls_if', 'snaplab_wom_servo'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Tự động mở rèm khi ánh sáng > 700 và đóng rèm khi ánh sáng < 200.',
      targetMetric: 'curtain_light_automation',
      operator: 'sequence',
      targetValue: ['BRIGHT_OPEN_CURTAIN', 'DARK_CLOSE_CURTAIN'],
    },
    aiTutor: {
      initialGreetingVi: 'Quan sát bánh răng nhỏ (8 răng) và bánh răng lớn (40 răng) trong mô phỏng 2D: bánh nhỏ quay mấy vòng thì bánh lớn quay được 1 vòng nhỉ?',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 9: Rèm cửa tự động. Giúp học sinh tính tỷ số truyền bánh răng khối lắp ghép và thiết lập hai ngưỡng sáng/tối chống nhiễu (Hysteresis).',
      commonMistakes: [
        {
          conditionCode: 'FLICKER_THRESHOLD',
          hintVi: 'Nếu dùng chung 1 mốc 500 cho cả mở và đóng, khi trời chạng vạng rèm sẽ đóng mở liên tục! Con hãy tách thành 2 mốc > 700 và < 200 nhé.',
        },
      ],
    },
  },
  {
    id: 'lesson-16',
    lessonNumber: 16,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Radar canh gác xoay quét',
    subtitleVi: 'Gắn cảm biến siêu âm lên bệ xoay khối lắp ghép, quét 180° để tìm "kẻ lạ" và bật đèn báo động',
    estimatedMinutes: 35,
    steamConceptsVi: ['Vòng lặp đếm góc (Sweep Loop)', 'Chùm tia hẹp & bước quét', 'Góc và khoảng cách (tọa độ cực)'],
    simulationType: 'svg-sonar',
    requiresLegoAssembly: true,
    legoStepCount: 12,
    manual: 'wom-rotating-rangefinder',
    hardwarePorts: [
      {
        port: 'WOM-P2P3',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Cảm biến siêu âm gắn trên bệ xoay',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'Trig → P2, Echo → P3' },
      },
      {
        port: 'WOM-SERVO-P1',
        component: 'servo_360',
        labelVi: 'Servo xoay bệ radar 0°–180°',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P1' },
      },
      {
        port: 'WOM-RGB',
        component: 'rgb_module',
        labelVi: 'Đèn RGB rời báo động (đỏ khi thấy vật lạ)',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'R → P13, G → P14, B → P12' },
      },
    ],
    defaultBlocklyBlocks: ['controls_for', 'snaplab_wom_servo', 'snaplab_wait_ms', 'snaplab_module_ultrasonic_cm', 'controls_if', 'snaplab_module_rgb'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Quét từ 0° đến 180°, và khi gặp vật lạ trong tầm 30 cm thì bật đèn RGB màu đỏ.',
      targetMetric: 'radar_patrol',
      operator: 'sequence',
      targetValue: ['RADAR_LEFT_END', 'RADAR_RIGHT_END', 'RADAR_TARGET_LOCKED'],
    },
    aiTutor: {
      initialGreetingVi: 'Kéo "kẻ lạ" đến một góc bất kỳ trong mô phỏng, rồi nhìn chùm tia radar: tia quét qua góc nào thì cảm biến mới thấy nó nhỉ?',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 16: Radar canh gác. Giúp học sinh tự phát hiện rằng bước quét lớn hơn bề rộng chùm tia sẽ bỏ sót vật, và cần khối Chờ để cảm biến kịp đo. Chỉ hỏi gợi mở, không đưa đáp án.',
      commonMistakes: [
        {
          conditionCode: 'STEP_TOO_BIG',
          hintVi: 'Radar quét nhảy mỗi lần 30° mà chùm tia chỉ rộng khoảng 24°, kẻ lạ có thể lọt qua khe hở! Con thử đổi bước nhảy của vòng lặp thế nào để không bỏ sót góc nào?',
        },
        {
          conditionCode: 'NO_WAIT_IN_SWEEP',
          hintVi: 'Servo cần chút thời gian để quay tới góc mới trước khi cảm biến đo. Con nghĩ trong vòng lặp còn thiếu khối lệnh nào để radar đợi một nhịp?',
        },
        {
          conditionCode: 'LED_NEVER_RED',
          hintVi: 'Đèn vẫn chưa chuyển đỏ dù kẻ lạ đang ở gần! Con kiểm tra xem khối "Nếu" đang so sánh khoảng cách với mốc nào nhé?',
        },
      ],
    },
  },
  {
    id: 'lesson-17',
    lessonNumber: 17,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Máy phát kẹo bằng cơ cấu cam',
    subtitleVi: 'Dùng cam khối lắp ghép biến chuyển động xoay của Servo thành cú đẩy thẳng, mỗi lần chỉ nhả đúng 1 viên kẹo',
    estimatedMinutes: 35,
    steamConceptsVi: ['Cơ cấu cam – cần đẩy (Cam & Follower)', 'Biến chuyển động xoay thành tịnh tiến', 'Chống nhận lặp (Debounce)'],
    simulationType: 'matter-2d',
    requiresLegoAssembly: true,
    legoStepCount: 15,
    manual: 'wom-interactive-box',
    hardwarePorts: [
      {
        port: 'WOM-P2P3',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Cảm biến siêu âm nhận bàn tay (gắn vào chỗ cảm biến hồng ngoại trong sách)',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'Trig → P2, Echo → P3' },
      },
      {
        port: 'WOM-SERVO-P1',
        component: 'servo_360',
        labelVi: 'Servo xoay cam đẩy viên kẹo',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P1' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_module_ultrasonic_cm', 'controls_if', 'snaplab_wom_servo', 'snaplab_wait_ms', 'controls_whileUntil'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Khi bàn tay đến gần (< 10 cm) cam đẩy ra đúng 1 viên kẹo, cam về vị trí cũ, và chỉ nhả viên tiếp theo khi bàn tay đã rút đi.',
      targetMetric: 'candy_dispenser_cycle',
      operator: 'sequence',
      targetValue: ['HAND_NEAR', 'CAM_PUSH', 'CANDY_DROPPED', 'CAM_HOME', 'ONE_PER_VISIT'],
    },
    aiTutor: {
      initialGreetingVi: 'Kéo thanh trượt góc Servo từ 0° đến 180° và nhìn cái cam hình quả trứng: lúc nào cần đẩy tiến ra nhiều nhất, lúc nào đứng yên nhỉ?',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 17: Máy phát kẹo bằng cam. Gợi mở để học sinh hiểu cam biến xoay thành đẩy thẳng và tự nhận ra lỗi nhả liên tục khi tay chưa rút (cần chờ tay rời đi). Chỉ hỏi gợi mở, không đưa đáp án.',
      commonMistakes: [
        {
          conditionCode: 'MULTI_DISPENSE_WHILE_HAND_NEAR',
          hintVi: 'Tay con vẫn để yên mà máy cứ nhả kẹo liên tục! Làm sao để máy chờ đến khi tay rút ra xa rồi mới sẵn sàng nhả viên mới?',
        },
        {
          conditionCode: 'CAM_NOT_RETURNING',
          hintVi: 'Cần đẩy đang kẹt ở ngoài nên viên kẹo kế tiếp không rơi xuống được. Sau khi đẩy xong, góc Servo cần quay về đâu để cam thu cần đẩy lại?',
        },
        {
          conditionCode: 'ANGLE_TOO_SMALL',
          hintVi: 'Viên kẹo mới nhích ra một chút rồi dừng ở mép khay! Hãy nhìn đường cong của cam: góc Servo cần đạt khoảng bao nhiêu để cần đẩy ra hết hành trình?',
        },
      ],
    },
  },

  // =========================================================================
  // LEVEL 3: ROBOTICS & XE TỰ HÀNH
  // =========================================================================
  {
    id: 'lesson-10',
    lessonNumber: 10,
    kit: 'snaplab',
    board: 'v2',
    level: 3,
    levelTitleVi: 'Cấp độ 3: Robotics & Xe tự hành',
    titleVi: 'Xe điều khiển qua trình duyệt (Web Gamepad)',
    subtitleVi: 'Chế tạo khung xe khối lắp ghép 2 bánh chủ động và điều khiển bằng tay cầm trên trình duyệt qua cáp USB',
    estimatedMinutes: 40,
    steamConceptsVi: ['Lái vi sai 2 bánh (Differential Drive)', 'Đóng gói hàm (Functions)', 'Giao tiếp máy tính và mạch'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: true,
    legoStepCount: 10,
    manual: 'pretty-car',
    hardwarePorts: [
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Trái',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'MOTOR-B',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Phải',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M3' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'procedures_defnoreturn', 'snaplab_on_gamepad_key', 'snaplab_drive_motors'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Định nghĩa đủ 4 hàm Tiến, Lùi, Rẽ Trái, Rẽ Phải và điều khiển xe hoàn thành sa bàn chữ Z.',
      targetMetric: 'gamepad_drive_commands',
      operator: 'sequence',
      targetValue: ['FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'BACKWARD'],
    },
    aiTutor: {
      initialGreetingVi: 'Bấm thử các nút mũi tên trên bảng điều khiển ảo để xem chiều quay của bánh trái và bánh phải giúp xe rẽ hướng như thế nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 10: Xe điều khiển Web Gamepad. Gợi mở nguyên lý lái vi sai (2 bánh quay ngược chiều để xoay tại chỗ) và đảo cực dây motor nếu xe chạy lùi.',
      commonMistakes: [
        {
          conditionCode: 'ONE_MOTOR_REVERSED',
          hintVi: 'Xe cứ xoay vòng tròn thay vì đi thẳng? Một bên bánh xe đang bị lắp ngược chiều dây rồi, con thử đảo giá trị tốc độ sang số âm cho bên đó xem sao!',
        },
      ],
    },
  },
  {
    id: 'lesson-11',
    lessonNumber: 11,
    kit: 'snaplab',
    board: 'v2',
    level: 3,
    levelTitleVi: 'Cấp độ 3: Robotics & Xe tự hành',
    titleVi: 'Xe tự hành tránh vật cản',
    subtitleVi: 'Lập trình thuật toán tự động né tường cho xe tự hành trong mê cung',
    estimatedMinutes: 40,
    steamConceptsVi: ['Vòng lặp phản hồi cảm biến (Sensor Feedback Loop)', 'Thuật toán tránh vật cản', 'Tư duy không gian'],
    simulationType: 'matter-2d',
    requiresLegoAssembly: true,
    legoStepCount: 11,
    manual: 'pretty-car-avoid',
    hardwarePorts: [
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Trái',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'MOTOR-B',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Phải',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M3' },
      },
      {
        port: 'PH2.0-1',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Cảm biến Siêu âm gắn mũi xe',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'P1 (Trig), P2 (Echo)' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_ultrasonic_cm', 'controls_if', 'snaplab_drive_motors', 'snaplab_wait_seconds'],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Xe tự chạy thẳng và thực hiện thành công ít nhất 3 lần tránh vật cản (< 20cm) mà không va chạm.',
      targetMetric: 'obstacles_avoided_count',
      operator: '>=',
      targetValue: 3,
    },
    aiTutor: {
      initialGreetingVi: 'Hãy thả chiếc xe ảo vào sa bàn mê cung 2D trước để kiểm tra xem thuật toán của con có giúp xe thoát khỏi góc tường không nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 11: Xe tự hành tránh vật cản. Gợi ý học sinh chuỗi hành động: Dừng -> Lùi nhẹ -> Xoay hướng -> Tiếp tục tiến.',
      commonMistakes: [
        {
          conditionCode: 'TURN_WITHOUT_REVERSE',
          hintVi: 'Xe tiến sát tường quá mới rẽ nên mũi xe bị quẹt vào tường! Con thử cho xe lùi lại 0.5 giây trước khi xoay hướng nhé.',
        },
      ],
    },
  },
  {
    id: 'lesson-12',
    lessonNumber: 12,
    kit: 'snaplab',
    board: 'v2',
    level: 3,
    levelTitleVi: 'Cấp độ 3: Robotics & Xe tự hành',
    titleVi: 'Robot thú cưng bám theo chủ',
    subtitleVi: 'Ứng dụng khái niệm Vùng chết (Deadband) giữ khoảng cách thông minh',
    estimatedMinutes: 35,
    steamConceptsVi: ['Vùng chết điều khiển (Deadband)', 'Ổn định hệ thống (Chống rung giật)', 'Tương tác người - máy'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: true,
    legoStepCount: 11,
    manual: 'pretty-car-avoid',
    hardwarePorts: [
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Trái',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'MOTOR-B',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Phải',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M3' },
      },
      {
        port: 'PH2.0-1',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Mắt siêu âm theo dõi bàn tay',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'P1 (Trig), P2 (Echo)' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_buzzer',
        labelVi: 'Tiếng kêu vui vẻ của thú cưng',
        cableType: 'Built-in',
        pinInfo: { microbit: 'P0' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_ultrasonic_cm', 'controls_if', 'logic_operation', 'snaplab_drive_motors', 'snaplab_play_beep'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Kiểm chứng đủ 3 vùng phản ứng: < 10cm lùi lại, 10–20cm đứng yên phát tiếng kêu, > 20cm tiến theo.',
      targetMetric: 'pet_robot_zones',
      operator: 'sequence',
      targetValue: ['ZONE_TOO_CLOSE_BACK', 'ZONE_SWEET_SPOT_IDLE', 'ZONE_TOO_FAR_FOLLOW'],
    },
    aiTutor: {
      initialGreetingVi: 'Di chuyển bàn tay ảo qua 3 vùng màu Đỏ - Xanh - Vàng trên thước đo để xem vì sao robot cần một "vùng an toàn" đứng yên nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 12: Robot thú cưng. Giải thích trực quan tại sao chọn 1 điểm cố định (15cm) gây giật cục và cần dùng khoảng 10–20cm.',
      commonMistakes: [
        {
          conditionCode: 'SINGLE_SETPOINT_JITTER',
          hintVi: 'Robot đang tiến lùi giật cục liên tục quanh mốc 15cm! Làm sao để tạo ra một khoảng nghỉ an toàn từ 10cm đến 20cm cho robot đứng yên?',
        },
      ],
    },
  },
  {
    id: 'lesson-13',
    lessonNumber: 13,
    kit: 'snaplab',
    board: 'v2',
    level: 3,
    levelTitleVi: 'Cấp độ 3: Robotics & Xe tự hành',
    titleVi: 'Xe ủi dọn đường thông minh',
    subtitleVi: 'Phối hợp hệ thống di chuyển bánh xe và cơ cấu nâng hạ gầu xúc Servo',
    estimatedMinutes: 45,
    steamConceptsVi: ['Hệ thống di chuyển & Cơ cấu chấp hành (Locomotion & End-effector)', 'Trọng tâm & Ma sát mặt sàn', 'Kỹ thuật cơ khí ứng dụng'],
    simulationType: 'r3f-3d',
    requiresLegoAssembly: true,
    legoStepCount: 19,
    // No bulldozer in either book: the Super Kit "Rocker transporter" is the closest (two motors, servo-lifted blade, button).
    manual: 'rocker-transporter',
    hardwarePorts: [
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Trái',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'MOTOR-B',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Phải',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M3' },
      },
      {
        port: 'SERVO-1',
        component: 'servo_sg90',
        labelVi: 'Servo 1: Nâng/hạ gầu xúc khối lắp ghép phía trước',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'S1' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_button',
        labelVi: 'Nút nhấn kích hoạt chế độ dọn đường',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Button A' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_on_button_pressed', 'snaplab_set_servo_angle', 'snaplab_drive_motors', 'snaplab_wait_seconds'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Hạ gầu xúc vừa chạm sàn (góc an toàn), đẩy vật cản về đích trong 3 giây rồi nâng gầu lên.',
      targetMetric: 'bulldozer_mission',
      operator: 'sequence',
      targetValue: ['SCOOP_DOWN_SAFE', 'PUSH_FORWARD_3S', 'SCOOP_UP'],
    },
    aiTutor: {
      initialGreetingVi: 'Quan sát kỹ gầm xe trong mô hình 3D: nếu hạ gầu xúc quá sâu xuống dưới mặt sàn thì điều gì sẽ xảy ra với hai bánh xe phía trước?',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 13: Xe ủi dọn đường. Gợi mở về lực ma sát và việc giới hạn góc hạ Servo để không nhấc bổng bánh xe chủ động.',
      commonMistakes: [
        {
          conditionCode: 'SCOOP_LIFTING_WHEELS',
          hintVi: 'Gầu xúc hạ quá thấp đã chống xuống sàn làm hai bánh xe quay tít trên không! Con hãy điều chỉnh góc hạ Servo cao hơn một chút nhé.',
        },
      ],
    },
  },

  // =========================================================================
  // LEVEL 4: TÍCH HỢP TRÍ TUỆ NHÂN TẠO (AI + PHẦN CỨNG)
  // =========================================================================
  {
    id: 'lesson-14',
    lessonNumber: 14,
    kit: 'snaplab',
    board: 'v2',
    level: 4,
    levelTitleVi: 'Cấp độ 4: Trí tuệ Nhân tạo (AI + Phần cứng)',
    titleVi: 'Điều khiển Robot bằng Cử chỉ tay (Computer Vision)',
    subtitleVi: 'Dùng AI nhận diện 21 khớp ngón tay qua Webcam để lái xe Robot không chạm',
    estimatedMinutes: 45,
    steamConceptsVi: ['Thị giác máy tính (Computer Vision)', 'Mô hình điểm mốc bàn tay (Hand Landmarks)', 'Điều khiển không chạm'],
    simulationType: 'ai-vision',
    requiresLegoAssembly: true,
    legoStepCount: 10,
    manual: 'pretty-car',
    hardwarePorts: [
      {
        port: 'WEBCAM',
        component: 'browser_webcam_hand',
        labelVi: 'Camera máy tính nhận diện cử chỉ tay',
        cableType: 'Browser-Media',
        pinInfo: { microbit: 'WebUSB/BLE Bridge' },
      },
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Trái',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'MOTOR-B',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Phải',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M3' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_ai_hand_gesture_is', 'controls_if', 'snaplab_drive_motors'],
    winCondition: {
      type: 'ai_intent_match',
      descriptionVi: 'Điều khiển robot thật phản hồi chính xác 3 cử chỉ tay: Xòe bàn tay (Tiến), Nắm tay (Dừng), Giơ 1 ngón (Rẽ phải).',
      targetMetric: 'hand_gestures_verified',
      operator: 'sequence',
      targetValue: ['OPEN_PALM_FORWARD', 'CLOSED_FIST_STOP', 'ONE_FINGER_RIGHT'],
    },
    aiTutor: {
      initialGreetingVi: 'Bật Camera lên và giơ bàn tay trước khung hình để xem 21 điểm khớp xương AI phát hiện được trên tay con nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 14: Điều khiển Robot bằng Thị giác máy tính. Giải thích cách AI đếm ngón tay dựa trên tọa độ khớp xương và lưu ý ánh sáng khi dùng camera.',
      commonMistakes: [
        {
          conditionCode: 'MISSING_STOP_GESTURE',
          hintVi: 'Khi con bỏ tay khỏi camera hoặc nắm tay lại, xe vẫn chạy tiếp! Con nhớ thêm nhánh điều kiện cho cử chỉ Nắm tay để xe dừng an toàn nhé.',
        },
      ],
    },
  },
  {
    id: 'lesson-15',
    lessonNumber: 15,
    kit: 'snaplab',
    board: 'v2',
    level: 4,
    levelTitleVi: 'Cấp độ 4: Trí tuệ Nhân tạo (AI + Phần cứng)',
    titleVi: 'Ngôi nhà thông minh điều khiển Giọng nói Tiếng Việt',
    subtitleVi: 'Ra lệnh bằng giọng nói tự nhiên để bật đèn, mở cửa và điều khiển quạt',
    estimatedMinutes: 45,
    steamConceptsVi: ['Nhận diện giọng nói (Speech-to-Text)', 'Trích xuất từ khóa ý định (Intent Recognition)', 'Hệ sinh thái IoT & AI'],
    simulationType: 'ai-speech',
    requiresLegoAssembly: true,
    legoStepCount: 15,
    manual: 'temperature-controlled-fan',
    hardwarePorts: [
      {
        port: 'MIC',
        component: 'browser_mic_speech',
        labelVi: 'Micro máy tính thu giọng nói tiếng Việt',
        cableType: 'Browser-Media',
        pinInfo: { microbit: 'WebUSB/BLE Bridge' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_rgb',
        labelVi: 'Đèn phòng khách: ma trận LED 5×5 của micro:bit',
        cableType: 'Built-in',
        pinInfo: { microbit: '5x5 LED' },
      },
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Quạt trần phòng khách',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'SERVO-1',
        component: 'servo_sg90',
        labelVi: 'Cửa chính tự động',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'S1' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_ai_speech_contains', 'controls_if', 'snaplab_set_rgb', 'snaplab_set_dc_motor_speed', 'snaplab_set_servo_angle'],
    winCondition: {
      type: 'ai_intent_match',
      descriptionVi: 'Ra lệnh bằng giọng nói tiếng Việt kích hoạt thành công cả 3 lệnh: "mở cửa", "bật quạt" và "tắt hết".',
      targetMetric: 'voice_intents_verified',
      operator: 'sequence',
      targetValue: ['INTENT_OPEN_DOOR', 'INTENT_FAN_ON', 'INTENT_ALL_OFF'],
    },
    aiTutor: {
      initialGreetingVi: 'Hãy bấm nút Micro và thử nói một câu tự nhiên như "Trời nóng quá, bật quạt lên giúp mình" xem AI hiểu ý con như thế nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 15: Nhà thông minh điều khiển giọng nói. Gợi mở sự khác biệt giữa so sánh bằng chính xác (Exact Match) và tìm từ khóa chứa trong câu (Contains Keyword).',
      commonMistakes: [
        {
          conditionCode: 'EXACT_STRING_MATCH',
          hintVi: 'Nếu con dùng khối "Bằng chính xác với từ Mở cửa", khi nói "Làm ơn mở cửa giúp mình" máy sẽ không hiểu! Con nên dùng khối "Văn bản chứa từ khóa" nhé.',
        },
      ],
    },
  },
  {
    id: 'lesson-18',
    lessonNumber: 18,
    kit: 'snaplab',
    board: 'v2',
    level: 4,
    levelTitleVi: 'Cấp độ 4: Kết hợp nhiều cảm biến',
    titleVi: 'Trạm thời tiết mini cảnh báo nắng nóng',
    subtitleVi: 'Kết hợp cảm biến ánh sáng và nhiệt độ để đổi màu đèn và bật còi cảnh báo',
    estimatedMinutes: 40,
    steamConceptsVi: ['Kết hợp nhiều cảm biến (Sensor Fusion)', 'Ngưỡng cảnh báo (Threshold)', 'Điều kiện Và / Hoặc (AND / OR)'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: true,
    legoStepCount: 6,
    hardwarePorts: [
      {
        port: 'ONBOARD',
        component: 'onboard_light',
        labelVi: 'Cảm biến ánh sáng: ma trận LED 5×5 của micro:bit',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'light_temp_combo',
        labelVi: 'Cảm biến nhiệt độ: có sẵn trong chip micro:bit',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Built-in' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_rgb',
        labelVi: 'Đèn báo thời tiết: ma trận LED 5×5 (↑ mát, ◇ tối, ✕ nóng)',
        cableType: 'Built-in',
        pinInfo: { microbit: '5x5 LED' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_buzzer',
        labelVi: 'Còi cảnh báo nắng nóng',
        cableType: 'Built-in',
        pinInfo: { microbit: 'P0' },
      },
    ],
    defaultBlocklyBlocks: [
      'snaplab_forever',
      'snaplab_read_light',
      'snaplab_read_temp',
      'controls_if',
      'logic_compare',
      'logic_operation',
      'snaplab_set_rgb',
      'snaplab_play_beep',
      'snaplab_display_dashboard_value',
    ],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Trạm báo đúng 3 tình huống: ngày mát (ánh sáng mạnh, nhiệt độ thấp) đèn ↑ (Xanh); trời tối đèn ◇ (Vàng); nắng nóng trên 35°C đèn ✕ (Đỏ) kèm còi.',
      targetMetric: 'weather_station_alert',
      operator: 'sequence',
      targetValue: ['WEATHER_DAY_COOL', 'WEATHER_NIGHT', 'WEATHER_HEAT_ALERT'],
    },
    aiTutor: {
      initialGreetingVi: 'Con thử kéo thanh nhiệt độ và độ sáng xem trạm thời tiết phản ứng ra sao nhé! Trạm cần nhìn cả hai cảm biến cùng lúc đó.',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 18: Trạm thời tiết mini. Gợi mở việc dùng khối Và / Hoặc để kết hợp hai cảm biến, và thứ tự kiểm tra các điều kiện (cảnh báo nguy hiểm nên được xét trước). Không đưa đáp án trực tiếp.',
      commonMistakes: [
        {
          conditionCode: 'ALERT_CHECKED_LAST',
          hintVi: 'Trời nóng mà đèn vẫn Vàng vì điều kiện "trời tối" được kiểm tra trước! Con thử xét cảnh báo nóng trước tiên xem sao nhé.',
        },
      ],
    },
  },
  {
    id: 'lesson-19',
    lessonNumber: 19,
    kit: 'snaplab',
    board: 'v2',
    level: 4,
    levelTitleVi: 'Cấp độ 4: Trí tuệ Nhân tạo (AI + Phần cứng)',
    titleVi: 'Xe Robot an toàn: Cử chỉ tay + Tự phanh',
    subtitleVi: 'Điều khiển xe bằng cử chỉ tay nhưng xe tự phanh khi siêu âm thấy vật cản',
    estimatedMinutes: 50,
    steamConceptsVi: ['Ưu tiên an toàn (Safety Override)', 'Kết hợp AI và cảm biến', 'Điều kiện lồng nhau'],
    simulationType: 'ai-vision',
    requiresLegoAssembly: true,
    legoStepCount: 11,
    manual: 'pretty-car-avoid',
    hardwarePorts: [
      {
        port: 'WEBCAM',
        component: 'browser_webcam_hand',
        labelVi: 'Camera máy tính nhận diện cử chỉ tay',
        cableType: 'Browser-Media',
        pinInfo: { microbit: 'WebUSB/BLE Bridge' },
      },
      {
        port: 'PH2.0-1',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Mắt siêu âm phía trước xe',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'P1 (Trig), P2 (Echo)' },
      },
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Trái',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'MOTOR-B',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Phải',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M3' },
      },
    ],
    defaultBlocklyBlocks: [
      'snaplab_forever',
      'snaplab_ai_hand_gesture_is',
      'snaplab_read_ultrasonic_cm',
      'controls_if',
      'logic_compare',
      'logic_operation',
      'snaplab_drive_motors',
    ],
    winCondition: {
      type: 'ai_intent_match',
      descriptionVi: 'Xòe tay thì xe tiến; khi có vật cản gần hơn 15 cm xe tự dừng dù tay vẫn xòe; dọn vật cản đi thì xe tiến tiếp.',
      targetMetric: 'safe_gesture_drive',
      operator: 'sequence',
      targetValue: ['GESTURE_FORWARD_CLEAR', 'OBSTACLE_AUTO_STOP', 'RESUME_AFTER_CLEAR'],
    },
    aiTutor: {
      initialGreetingVi: 'Xòe tay cho xe chạy, rồi đặt một vật cản trước xe xem chuyện gì xảy ra nhé! Theo con, lệnh nào nên được ưu tiên: cử chỉ hay cảm biến?',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 19: Xe an toàn kết hợp cử chỉ tay và siêu âm. Gợi mở khái niệm ưu tiên an toàn: kiểm tra vật cản trước, rồi mới xét cử chỉ. Không đưa đáp án trực tiếp.',
      commonMistakes: [
        {
          conditionCode: 'GESTURE_OVERRIDES_SENSOR',
          hintVi: 'Xe vẫn đâm vào vật cản vì lệnh tay được xét trước cảm biến! Con thử nghĩ xem điều kiện nào cần được kiểm tra đầu tiên để xe an toàn nhé.',
        },
      ],
    },
  },
  {
    id: 'lesson-20',
    lessonNumber: 20,
    kit: 'snaplab',
    board: 'v2',
    level: 3,
    levelTitleVi: 'Cấp độ 3: Robotics & Xe tự hành',
    titleVi: 'Cảm biến đỗ xe: bíp nhanh dần',
    subtitleVi: 'Lập trình xe tiến vào gara: càng gần tường xe càng chạy chậm và còi càng kêu dồn dập, rồi dừng đúng vạch',
    estimatedMinutes: 40,
    steamConceptsVi: [
      'Phản hồi tỉ lệ (càng gần càng chậm)',
      'Chia mức theo khoảng cách (Nếu / Nếu không nếu / Ngược lại)',
      'Xe cần thời gian để dừng: độ trễ giữa đo và phản ứng',
    ],
    simulationType: 'rover-arena',
    rover: {
      arena: 'straight-wall',
      start: { x: 90, y: 30, headingDeg: 0 },
      showSonarBeam: true,
      sensorOnServo: false,
      showGoals: false,
      parkWindowCm: [6, 14],
    },
    requiresLegoAssembly: true,
    legoStepCount: 11,
    manual: 'pretty-car-avoid',
    hardwarePorts: [
      {
        port: 'MOTOR-A',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Trái',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M1' },
      },
      {
        port: 'MOTOR-B',
        component: 'dc_motor_tt',
        labelVi: 'Động cơ Bánh Phải',
        cableType: 'Motor-2Pin',
        pinInfo: { microbit: 'M3' },
      },
      {
        port: 'PH2.0-1',
        component: 'ultrasonic_hcsr04p',
        labelVi: 'Mắt siêu âm gắn mũi xe, nhìn thẳng vào tường gara',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'P1 (Trig), P2 (Echo)' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_buzzer',
        labelVi: 'Còi báo khoảng cách (bíp dày dần khi lại gần tường)',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Loa tích hợp micro:bit V2' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_rgb',
        labelVi: 'Đèn tín hiệu: ma trận LED 5×5 (↑ khi đã đỗ đúng vạch)',
        cableType: 'Built-in',
        pinInfo: { microbit: '5x5 LED Matrix' },
      },
    ],
    defaultBlocklyBlocks: [
      'snaplab_forever',
      'controls_whileUntil',
      'snaplab_read_ultrasonic_cm',
      'controls_if',
      'logic_compare',
      'snaplab_set_dc_motor_speed',
      'snaplab_drive_motors',
      'snaplab_play_beep',
      'snaplab_wait_ms',
      'snaplab_set_rgb',
    ],
    winCondition: {
      type: 'sensor_threshold',
      descriptionVi:
        'Xe tiến vào gara rồi dừng hẳn, mũi xe cách tường 6–14 cm và giữ yên 1,5 giây. Trên mô phỏng, xe còn phải đổi tốc độ ít nhất 2 lần và không đâm tường.',
      targetMetric: 'ultrasonic_cm',
      operator: 'between',
      targetValue: [6, 14],
      holdDurationMs: 1500,
      secondary: {
        targetMetric: 'distinct_motor_speeds_before_stop',
        operator: '>=',
        targetValue: 2,
        measurable: 'sim-only',
      },
    },
    aiTutor: {
      initialGreetingVi: 'Chào tài xế nhí! Hãy bấm chạy thử xe và lắng nghe tiếng còi: khi xe lại gần tường, tiếng bíp thay đổi thế nào nhỉ?',
      socraticSystemPrompt:
        'Bạn là Gia sư AI của SnapLab hướng dẫn học sinh 7-14 tuổi làm Bài 20: Cảm biến đỗ xe. Mục tiêu: học sinh tự khám phá rằng xe nên chạy chậm dần và còi bíp dày dần khi tiến sát tường, và xe cần một chút quãng đường để dừng sau khi phát hiện. Chỉ trả lời bằng tiếng Việt, tối đa 2 câu, mỗi lần chỉ một câu hỏi gợi mở. TUYỆT ĐỐI không nói ra các con số ngưỡng khoảng cách (mốc đổi mức, mốc dừng), không nói giá trị tốc độ cụ thể, không viết hộ chương trình hay chỉ tên khối lệnh cần dùng. Khi học sinh sai, hãy hỏi về hậu quả quan sát được (xe đâm tường, dừng quá xa, chạy một tốc độ suốt) để các em tự sửa. Dùng từ "khối lắp ghép" thay cho tên hãng đồ chơi. Giọng điệu thân thiện, khích lệ.',
      commonMistakes: [
        {
          conditionCode: 'COLLISION',
          hintVi: 'Xe chạm vào tường rồi! Theo con, lúc còn gần tường xe đang chạy nhanh hay chậm, và xe có kịp dừng không?',
        },
        {
          conditionCode: 'PARKED_TOO_FAR',
          hintVi: 'Xe đã dừng hẳn nhưng mũi xe vẫn còn cách tường khá xa! Con đang cho xe dừng khi mắt siêu âm đọc được mấy cm, và vạch đỗ nằm ở đâu?',
        },
        {
          conditionCode: 'PARKED_TOO_CLOSE',
          hintVi: 'Xe đã dừng rất sát tường! Theo con, lúc xe dừng mắt siêu âm đang đọc mấy cm, và mũi xe đang ở đâu so với vạch đỗ?',
        },
        {
          conditionCode: 'SINGLE_SPEED_APPROACH',
          hintVi: 'Theo con, tốc độ của xe nên thay đổi thế nào giữa lúc còn xa và lúc đã gần tường?',
        },
      ],
    },
  },

  // ---------------------------------------------------------------------------------------------
  // Super Kit (Yahboom Building:bit + Super:bit board). Hidden unless NEXT_PUBLIC_ENABLE_SUPERKIT=1.
  // See docs/kits/yahboom-superkit.md and docs/kits/yahboom-superkit-design.md.
  // ---------------------------------------------------------------------------------------------
  {
    id: 'superkit-pretty-car',
    lessonNumber: 1,
    kit: 'yahboom-superkit',
    board: 'v2',
    draft: true,
    level: 3,
    levelTitleVi: 'Cấp độ 3: Robotics & Xe tự hành',
    titleVi: 'Xe Pretty car: chạy hình vuông',
    subtitleVi: 'Lắp chiếc xe hai bánh từ bộ Super Kit, rồi lập trình cho xe chạy một vòng hình vuông và dừng lại',
    estimatedMinutes: 40,
    steamConceptsVi: ['Hai động cơ điều khiển hai bánh', 'Chạy thẳng và rẽ', 'Chuỗi lệnh lặp lại'],
    // No `rover` config yet: the simulation step shows "Sắp có" until the Super Kit hardware layer exists.
    simulationType: 'rover-arena',
    requiresLegoAssembly: true,
    legoStepCount: 10,
    manual: 'pretty-car',
    hardwarePorts: [],
    defaultBlocklyBlocks: [],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi:
        'Xe chạy thẳng, rẽ trái ba lần theo hình vuông rồi dừng hẳn.',
      targetMetric: 'drive',
      operator: 'sequence',
      targetValue: ['FORWARD', 'LEFT', 'FORWARD', 'LEFT', 'FORWARD', 'LEFT', 'FORWARD', 'STOP'],
    },
    aiTutor: {
      initialGreetingVi: 'Chào bạn nhỏ! Bài này đang được chuẩn bị. Trong lúc chờ, con thử đoán xem xe hai bánh rẽ trái bằng cách nào nhé?',
      socraticSystemPrompt:
        'Bạn là Gia sư AI của SnapLab hướng dẫn học sinh 7-14 tuổi làm bài xe Pretty car của bộ Super Kit (bài đang được chuẩn bị). Chỉ trả lời bằng tiếng Việt, tối đa 2 câu, mỗi lần một câu hỏi gợi mở. Không viết hộ chương trình và không nói tên khối lệnh. Dùng từ "khối lắp ghép" thay cho tên hãng đồ chơi.',
      commonMistakes: [],
    },
  },

  {
    id: 'lesson-21',
    lessonNumber: 21,
    kit: 'snaplab',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Làm quen Tín hiệu & Cảm biến',
    titleVi: 'Xúc xắc điện tử',
    subtitleVi: 'Lắc micro:bit để gieo ra một mặt xúc xắc ngẫu nhiên từ 1 đến 6',
    estimatedMinutes: 15,
    steamConceptsVi: ['Sự kiện (Event): lắc để kích hoạt', 'Số ngẫu nhiên & xác suất', 'Gia tốc kế'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'ONBOARD',
        component: 'onboard_accel',
        labelVi: 'Gia tốc kế: có sẵn trong micro:bit, biết khi con lắc',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_led_matrix',
        labelVi: 'Ma trận LED 5×5 hiện số chấm của xúc xắc',
        cableType: 'Built-in',
        pinInfo: { microbit: '5x5 LED' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_on_shake', 'snaplab_random_int', 'snaplab_show_number', 'snaplab_wait_seconds'],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Lắc nhiều lần để xúc xắc ra ít nhất 4 mặt khác nhau, chỉ gồm các số từ 1 đến 6.',
      targetMetric: 'distinct_dice_faces',
      operator: '>=',
      targetValue: 4,
    },
    aiTutor: {
      initialGreetingVi: 'Chào nhà sáng chế! Hãy lắc micro:bit ảo vài lần và đếm xem mặt nào ra nhiều nhất nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 21: Xúc xắc điện tử. Chỉ gợi mở bằng tiếng Việt, tối đa 2 câu, không đưa đáp án hay viết hộ khối lệnh. Dẫn học sinh tự nhận ra khối số ngẫu nhiên phải nằm trong sự kiện lắc và khoảng số phải là 1 đến 6.',
      commonMistakes: [
        {
          conditionCode: 'RANDOM_OUTSIDE_SHAKE',
          hintVi: 'Lắc thế nào xúc xắc cũng hiện cùng một số! Con nghĩ khối "số ngẫu nhiên" nên đặt ở đâu để mỗi lần lắc lại chọn một số mới?',
        },
        {
          conditionCode: 'DICE_RANGE_WRONG',
          hintVi: 'Xúc xắc của con lúc hiện số 0, lúc lại hiện số 7! Con hãy nhìn một con xúc xắc thật xem mặt nhỏ nhất và lớn nhất là mấy nhé?',
        },
      ],
    },
  },
  {
    id: 'lesson-22',
    lessonNumber: 22,
    kit: 'snaplab',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Làm quen Tín hiệu & Cảm biến',
    titleVi: 'Thước thăng bằng bong bóng nước',
    subtitleVi: 'Nghiêng micro:bit để kiểm tra mặt bàn có phẳng không',
    estimatedMinutes: 20,
    steamConceptsVi: ['Gia tốc kế & góc nghiêng', 'Ngưỡng và khoảng cho phép', 'Đo lường trong xây dựng'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'ONBOARD',
        component: 'onboard_accel',
        labelVi: 'Gia tốc kế: đo độ nghiêng trái/phải, có sẵn trong micro:bit',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_led_matrix',
        labelVi: 'Ma trận LED 5×5 hiện ✓ khi mặt bàn phẳng',
        cableType: 'Built-in',
        pinInfo: { microbit: '5x5 LED' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_tilt_x', 'snaplab_show_icon', 'controls_if', 'logic_compare', 'logic_operation'],
    winCondition: {
      type: 'sensor_threshold',
      descriptionVi: 'Khi bàn nghiêng, micro:bit không hiện ✓; giữ mặt bàn phẳng (nghiêng trong khoảng -3° đến 3°) trong 2 giây thì micro:bit hiện ✓.',
      targetMetric: 'level_ok',
      operator: '==',
      targetValue: 1,
      holdDurationMs: 2000,
    },
    aiTutor: {
      initialGreetingVi: 'Thử kéo thanh trượt để nghiêng chiếc bàn ảo, xem bong bóng nước chạy về phía nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 22: Thước thăng bằng. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu. Dẫn học sinh tự nhận ra phẳng nghĩa là nghiêng gần 0 ở cả hai phía, cần cả mốc âm và mốc dương, và phải kiểm tra liên tục.',
      commonMistakes: [
        {
          conditionCode: 'ONE_SIDED_CHECK',
          hintVi: 'Nghiêng sang phải thì báo đúng, nhưng nghiêng sang trái vẫn báo "phẳng"! Con nghĩ độ nghiêng sang trái có dấu gì, và mình đã kiểm tra phía đó chưa?',
        },
        {
          conditionCode: 'NO_LOOP',
          hintVi: 'Hình chỉ hiện một lần lúc bật rồi đứng im dù con nghiêng bàn! Con cần đặt phép đo ở đâu để micro:bit đo liên tục?',
        },
      ],
    },
  },
  {
    id: 'lesson-23',
    lessonNumber: 23,
    kit: 'snaplab',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Làm quen Tín hiệu & Cảm biến',
    titleVi: 'La bàn tìm hướng Bắc',
    subtitleVi: 'Hiệu chuẩn la bàn rồi lập trình LED chỉ đúng hướng Bắc, Đông, Nam, Tây',
    estimatedMinutes: 25,
    steamConceptsVi: ['Từ trường Trái Đất & la bàn', 'Hiệu chuẩn cảm biến', 'Góc 0°–360° và chia khoảng hướng'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'ONBOARD',
        component: 'onboard_compass',
        labelVi: 'La bàn: có sẵn trong micro:bit, cần hiệu chuẩn lần đầu',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_led_matrix',
        labelVi: 'Ma trận LED 5×5 hiện chữ N, E, S, W',
        cableType: 'Built-in',
        pinInfo: { microbit: '5x5 LED' },
      },
    ],
    defaultBlocklyBlocks: [
      'snaplab_calibrate_compass',
      'snaplab_forever',
      'snaplab_read_compass_heading',
      'controls_if',
      'logic_compare',
      'logic_operation',
      'snaplab_show_text',
    ],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Hiệu chuẩn xong, xoay micro:bit để LED hiện đúng N, E, S, W lần lượt khi hướng chỉ tới đúng phía.',
      targetMetric: 'compass_directions',
      operator: 'sequence',
      targetValue: ['NORTH_OK', 'EAST_OK', 'SOUTH_OK', 'WEST_OK'],
    },
    aiTutor: {
      initialGreetingVi: 'Thử xoay micro:bit ảo một vòng tròn và xem kim chỉ về hướng nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 23: La bàn. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu. Dẫn học sinh tự nhận ra: cần hiệu chuẩn trước, và hướng Bắc nằm sát cả 0° và 360° nên phải dùng "hoặc".',
      commonMistakes: [
        {
          conditionCode: 'NO_CALIBRATION',
          hintVi: 'La bàn của con chỉ lệch so với hướng thật! Trước khi đọc hướng, micro:bit cần làm gì để "làm quen" với từ trường xung quanh?',
        },
        {
          conditionCode: 'NORTH_WRAP_AROUND',
          hintVi: 'Khi micro:bit chỉ về hướng 355° thì LED không hiện N! Hướng Bắc nằm gần 0° ở cả hai phía vạch số 0, vậy một điều kiện duy nhất đã đủ chưa?',
        },
      ],
    },
  },
  {
    id: 'lesson-24',
    lessonNumber: 24,
    kit: 'snaplab',
    board: 'v2',
    level: 3,
    levelTitleVi: 'Cấp độ 3: Âm thanh & Cảm biến nâng cao',
    titleVi: 'Đồng hồ tiếng ồn thư viện',
    subtitleVi: 'Dùng micro đo tiếng ồn, nhắc cả lớp nói nhỏ lại bằng hình mặt cười và tiếng bíp',
    estimatedMinutes: 30,
    steamConceptsVi: ['Âm thanh và mức ồn', 'Ngưỡng cảnh báo', 'Cảm ứng logo'],
    simulationType: 'canvas-wave',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'ONBOARD',
        component: 'onboard_mic',
        labelVi: 'Micro: có sẵn trên micro:bit V2 (lỗ nhỏ cạnh logo), đo mức âm thanh',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_buzzer',
        labelVi: 'Loa: có sẵn trên micro:bit V2, kêu bíp nhắc nhở',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_touch_logo',
        labelVi: 'Logo cảm ứng: chạm vào để ra lệnh',
        cableType: 'Built-in',
        pinInfo: { microbit: 'Không cần nối' },
      },
      {
        port: 'ONBOARD',
        component: 'onboard_led_matrix',
        labelVi: 'Ma trận LED 5×5: ☺ khi yên tĩnh, ✕ khi ồn',
        cableType: 'Built-in',
        pinInfo: { microbit: '5x5 LED' },
      },
    ],
    defaultBlocklyBlocks: [
      'snaplab_forever',
      'snaplab_read_sound_level',
      'controls_if',
      'logic_compare',
      'snaplab_show_icon',
      'snaplab_play_beep',
      'snaplab_on_logo_touched',
    ],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Phòng yên tĩnh thì hiện ☺; khi tiếng ồn vượt ngưỡng thì hiện ✕ và kêu bíp; sau khi yên lại thì hiện ☺ trở lại.',
      targetMetric: 'noise_monitor_cycle',
      operator: 'sequence',
      targetValue: ['QUIET_SMILE', 'LOUD_ALARM', 'QUIET_AGAIN'],
    },
    aiTutor: {
      initialGreetingVi: 'Hãy thử kéo mức ồn từ thì thầm đến la hét, xem sóng âm và thanh đo thay đổi thế nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 24: Đồng hồ tiếng ồn. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không nói trước ngưỡng đúng. Dẫn học sinh tự đo mức ồn lúc yên tĩnh rồi chọn ngưỡng, và nhớ có nhánh "ngược lại" để đèn trở lại cười.',
      commonMistakes: [
        {
          conditionCode: 'THRESHOLD_TOO_LOW',
          hintVi: 'Cả lúc lớp học im lặng đồng hồ vẫn kêu bíp! Con hãy nhìn mức ồn lúc yên tĩnh là bao nhiêu rồi chọn mốc cao hơn thế nhé?',
        },
        {
          conditionCode: 'MISSING_ELSE',
          hintVi: 'Lớp đã yên rồi mà hình ✕ vẫn sáng mãi! Khi tiếng ồn xuống thấp, con cần thêm nhánh nào để quay về ☺?',
        },
      ],
    },
  },
  {
    id: 'lesson-25',
    lessonNumber: 25,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Cửa tự động đón khách',
    subtitleVi: 'Có người tới thì cửa mở và đèn sáng, người đi rồi thì cửa đóng',
    estimatedMinutes: 30,
    steamConceptsVi: ['Cảm biến hồng ngoại thân nhiệt (PIR)', 'Điều kiện nếu / nếu không', 'Phối hợp 2 servo'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'WOM-P0',
        component: 'pir_motion',
        labelVi: 'Cảm biến người PIR',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'OUT → P0' },
      },
      {
        port: 'WOM-SERVO-P1',
        component: 'servo_360',
        labelVi: 'Servo cánh cửa trái',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P1' },
      },
      {
        port: 'WOM-SERVO-P2',
        component: 'servo_360',
        labelVi: 'Servo cánh cửa phải',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P2' },
      },
      {
        port: 'WOM-RGB',
        component: 'rgb_module',
        labelVi: 'Đèn RGB ở cửa',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'R → P13, G → P14, B → P12' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'controls_if', 'snaplab_pir_detected', 'snaplab_servo360', 'snaplab_module_rgb', 'snaplab_wait_seconds'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Đóng cửa (P1 = 180°, P2 = 180°) khi chưa có ai; có người thì mở (P1 = 270°, P2 = 80°) và bật đèn; người đi rồi thì đóng cửa, tắt đèn.',
      targetMetric: 'auto_door_cycle',
      operator: 'sequence',
      targetValue: ['DOOR_IDLE', 'DOOR_WELCOME', 'DOOR_CLOSED_AGAIN'],
    },
    aiTutor: {
      initialGreetingVi: 'Hãy thử cho bạn nhỏ bước tới cửa và quan sát cảm biến PIR đổi trạng thái nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 25: Cửa tự động. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không bao giờ đọc đáp án. Dẫn học sinh tự nhận ra cần cả hai nhánh: có người và không có người.',
      commonMistakes: [
        {
          conditionCode: 'NO_ELSE',
          hintVi: 'Cửa mở rồi mà người đi mất vẫn không đóng! Con đã dặn micro:bit làm gì khi KHÔNG thấy ai chưa?',
        },
        {
          conditionCode: 'ONE_DOOR',
          hintVi: 'Chỉ một cánh cửa chuyển động thôi! Hai cánh cửa nối vào mấy chân, và khối lệnh của con đã nhắc tới đủ chưa?',
        },
      ],
    },
  },
  {
    id: 'lesson-26',
    lessonNumber: 26,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Ống heo biết đếm xu',
    subtitleVi: 'Mỗi đồng xu rơi qua khe, màn 4 số tăng đúng 1',
    estimatedMinutes: 30,
    steamConceptsVi: ['Cảm biến hồng ngoại vật cản', 'Biến nhớ và đếm', 'Đếm một lần cho mỗi sự kiện'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'WOM-P2',
        component: 'ir_obstacle',
        labelVi: 'Cảm biến hồng ngoại ở khe xu',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'OUT → P2' },
      },
      {
        port: 'WOM-I2C',
        component: 'tube_4digit',
        labelVi: 'Màn hiển thị 4 chữ số',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'SCL → P19, SDA → P20' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'controls_if', 'controls_whileUntil', 'snaplab_ir_blocked', 'snaplab_memory_add', 'snaplab_memory_get', 'snaplab_tube_show', 'snaplab_wait_ms'],
    winCondition: {
      type: 'sensor_threshold',
      descriptionVi: 'Thả ít nhất 5 đồng xu, màn 4 số hiện đúng số xu đã thả (mỗi xu chỉ đếm một lần).',
      targetMetric: 'coins_counted_ok',
      operator: '==',
      targetValue: 1,
      holdDurationMs: 800,
    },
    aiTutor: {
      initialGreetingVi: 'Thả thử một đồng xu và xem cảm biến thấy xu trong bao lâu nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 26: Ống heo đếm xu. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không bao giờ đọc đáp án. Dẫn học sinh tự nhận ra micro:bit đọc cảm biến rất nhiều lần trong lúc một đồng xu còn che mắt cảm biến.',
      commonMistakes: [
        {
          conditionCode: 'COUNTED_MANY_TIMES',
          hintVi: 'Mới thả một xu mà số đã nhảy lên rất nhiều! Trong lúc xu còn che cảm biến, con nghĩ micro:bit đã kiểm tra bao nhiêu lần?',
        },
        {
          conditionCode: 'NOT_SHOWN',
          hintVi: 'Xu đã rơi mà màn số vẫn đứng yên! Con nhớ số xong thì ai sẽ đưa số đó lên màn?',
        },
      ],
    },
  },
  {
    id: 'lesson-27',
    lessonNumber: 27,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Gạt mưa điều khiển bằng cần gạt',
    subtitleVi: 'Đẩy cần gạt để quét kính, bấm nút để quét tự động',
    estimatedMinutes: 35,
    steamConceptsVi: ['Cần điều khiển 2 trục', 'Giới hạn góc quay an toàn', 'Nút bấm và vòng lặp'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'WOM-P2P3',
        component: 'joystick',
        labelVi: 'Cần gạt (joystick)',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'X → P2, Y → P3' },
      },
      {
        port: 'WOM-P10',
        component: 'button_module',
        labelVi: 'Nút bấm rời',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'OUT → P10' },
      },
      {
        port: 'WOM-SERVO-P1',
        component: 'servo_360',
        labelVi: 'Servo cần gạt mưa',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P1' },
      },
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'controls_if', 'controls_repeat_ext', 'snaplab_rocker_is', 'snaplab_module_button', 'snaplab_servo360', 'snaplab_wait_seconds', 'snaplab_wait_ms'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Dùng cần gạt đưa gạt mưa tới cả hai đầu kính (130° và 230°), rồi bấm nút để gạt tự quét qua lại. Gạt không được vượt ra ngoài 130°–230°.',
      targetMetric: 'wiper_control',
      operator: 'sequence',
      targetValue: ['WIPER_ONE_END', 'WIPER_OTHER_END', 'WIPER_AUTO'],
    },
    aiTutor: {
      initialGreetingVi: 'Kéo cần gạt trên màn hình và đoán xem gạt mưa nên quay về góc nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 27: Gạt mưa. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không bao giờ đọc đáp án. Dẫn học sinh tự tìm hai góc ở mép kính và nhận ra gạt phải tự quét nhiều lượt khi bấm nút.',
      commonMistakes: [
        {
          conditionCode: 'OUT_OF_GLASS',
          hintVi: 'Gạt mưa văng ra ngoài khung kính rồi! Hai mép kính ứng với những góc nào nhỉ?',
        },
        {
          conditionCode: 'NO_AUTO_SWIPE',
          hintVi: 'Bấm nút mà gạt chỉ quay một lần rồi đứng im! Muốn quét qua lại thì servo cần đi tới mấy vị trí, và có cần chờ giữa chúng không?',
        },
      ],
    },
  },
  {
    id: 'lesson-28',
    lessonNumber: 28,
    kit: 'wom-sensor',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ khí chuyển động khối lắp ghép & Servo',
    titleVi: 'Hoa hướng dương tìm nắng',
    subtitleVi: 'Quay đầu hoa quét một vòng, nhớ chỗ sáng nhất rồi quay về đó',
    estimatedMinutes: 40,
    steamConceptsVi: ['Cảm biến ánh sáng', 'Vòng lặp quét góc', 'Tìm giá trị lớn nhất'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      {
        port: 'WOM-P2',
        component: 'light_module',
        labelVi: 'Cảm biến ánh sáng trên đầu hoa',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'OUT → P2' },
      },
      {
        port: 'WOM-SERVO-P1',
        component: 'servo_360',
        labelVi: 'Servo xoay đầu hoa',
        cableType: 'Servo-3Pin',
        pinInfo: { microbit: 'Dây vàng → P1' },
      },
      {
        port: 'WOM-I2C',
        component: 'tube_4digit',
        labelVi: 'Màn 4 số hiện độ sáng',
        cableType: 'PH2.0-4Pin',
        pinInfo: { microbit: 'SCL → P19, SDA → P20' },
      },
    ],
    defaultBlocklyBlocks: ['controls_for', 'snaplab_servo360', 'snaplab_wait_seconds', 'snaplab_module_light', 'snaplab_keep_brightest', 'snaplab_best_angle', 'snaplab_tube_show'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Quét đầu hoa từ 60° đến 300°, tìm hướng sáng nhất rồi quay về đúng hướng đó và hiện độ sáng lên màn 4 số.',
      targetMetric: 'sunflower_search',
      operator: 'sequence',
      targetValue: ['SUN_FOUND'],
    },
    aiTutor: {
      initialGreetingVi: 'Kéo đầu hoa qua lại và xem con số độ sáng lớn nhất khi nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 28: Hoa hướng dương. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không bao giờ đọc đáp án. Dẫn học sinh tự nghĩ cách so sánh nhiều lần đo và chờ servo quay tới nơi rồi mới đo.',
      commonMistakes: [
        {
          conditionCode: 'NO_WAIT',
          hintVi: 'Hoa quay chưa tới nơi mà đã đo rồi! Con nghĩ servo cần gì giữa lúc quay và lúc đo?',
        },
        {
          conditionCode: 'NOT_RETURNED',
          hintVi: 'Hoa quét xong lại đứng ở cuối đường! Con đã nhớ được góc sáng nhất, vậy làm sao để hoa quay về đó?',
        },
      ],
    },
  },
  ...MICROBIT_COURSE,
  ...MICROBIT_PROJECTS,
];

/** Every lesson, numbered from 1 inside its own tab (the ids do not change). */
export const SNAPLAB_CURRICULUM: LessonConfig[] = renumberByTab(RAW_CURRICULUM);

/**
 * Helper: Retrieve a single lesson by its slug ID
 */
export function getLessonById(id: string): LessonConfig | undefined {
  return SNAPLAB_CURRICULUM.find((lesson) => lesson.id === id);
}

/**
 * Helper: Retrieve all lessons belonging to a specific difficulty level (1..4)
 */
export function getLessonsByLevel(level: 1 | 2 | 3 | 4 | 5): LessonConfig[] {
  return SNAPLAB_CURRICULUM.filter((lesson) => lesson.level === level);
}
