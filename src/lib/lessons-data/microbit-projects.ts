import type { EdgePortType, HardwareComponentType, LessonConfig, PortMapping, WinCondition } from './curriculum';
import { atLeast, inOrder } from './course-factory';

/**
 * "Các dự án với microbit": projects from Microsoft MakeCode (makecode.microbit.org/projects), rebuilt with SnapLab blocks
 * that look and behave like the MakeCode ones. Parts are clipped straight onto the micro:bit's rings with crocodile clips,
 * as in the MakeCode pictures. Where two boards talk by radio, both run the same program, like the MakeCode simulator.
 * Simulations: components/simulations/ProjectSims.tsx.
 */

const LEVEL_TITLE: Record<2 | 3 | 4, string> = {
  2: 'Cấp độ 2: Dự án đồ chơi servo & cảm biến tự làm',
  3: 'Cấp độ 3: Dự án khoa học & radio',
  4: 'Cấp độ 4: Dự án radio & trí tuệ nhân tạo',
};

const onboard = (component: HardwareComponentType, labelVi: string): PortMapping => ({
  port: 'ONBOARD',
  component,
  labelVi,
  cableType: 'Built-in',
  pinInfo: { microbit: component === 'onboard_led_matrix' ? '5x5 LED' : 'Không cần nối' },
});

const clip = (pin: 'P0' | 'P1' | 'P2', component: HardwareComponentType, labelVi: string, wiresVi: string): PortMapping => ({
  port: `EDGE-${pin}` as EdgePortType,
  component,
  labelVi,
  cableType: 'Croc-Clip',
  pinInfo: { microbit: wiresVi },
});

const PART = {
  led: (what: string) => onboard('onboard_led_matrix', `Ma trận LED 5×5: ${what}`),
  buttons: (what: string) => onboard('onboard_button', `Nút A và nút B: ${what}`),
  accel: (what: string) => onboard('onboard_accel', `Gia tốc kế: ${what}`),
  light: (what: string) => onboard('onboard_light', `Cảm biến ánh sáng: ${what}`),
  radio: (what: string) => onboard('onboard_radio', `Radio có sẵn trên micro:bit: ${what}`),
  logo: (what: string) => onboard('onboard_touch_logo', `Logo cảm ứng (micro:bit V2): ${what}`),
  mic: (what: string) => onboard('onboard_mic', `Micro (micro:bit V2): ${what}`),
  servo: (pin: 'P0' | 'P1' | 'P2', what: string) =>
    clip(pin, 'servo_sg90', `Servo SG90: ${what}`, `Dây cam (tín hiệu) → ${pin} · dây đỏ → 3V · dây nâu → GND`),
  servo360: (pin: 'P0' | 'P1' | 'P2', what: string) =>
    clip(pin, 'servo_360', `Servo quay liên tục 360°: ${what}`, `Dây cam (tín hiệu) → ${pin} · dây đỏ → 3V · dây nâu → GND`),
  foil: (pin: 'P0' | 'P1' | 'P2', what: string) =>
    clip(pin, 'foil_touch', `Giấy bạc: ${what}`, `Giấy bạc → ${pin} · một dải khác (hoặc tay kia) chạm GND`),
  nails: (what: string) => clip('P0', 'nail_probe', `Hai cây đinh: ${what}`, 'Đinh thứ nhất → P0 · đinh thứ hai → 3V'),
  ledOn: (pin: 'P1' | 'P2', what: string) => clip(pin, 'led_red', `Đèn LED đỏ: ${what}`, `Chân dài → ${pin} · chân ngắn → GND`),
};

interface ProjectDef {
  n: number;
  level: 2 | 3 | 4;
  titleVi: string;
  subtitleVi: string;
  minutes: number;
  concepts: string[];
  hardware: PortMapping[];
  blocks: string[];
  win: WinCondition;
  greeting: string;
  guide: string;
  mistakes: { conditionCode: string; hintVi: string }[];
}

/** Lesson numbers start at 101 so that, inside a level, the projects come after the older lessons of the tab. */
function project(def: ProjectDef): LessonConfig {
  return {
    id: `project-${String(def.n).padStart(2, '0')}`,
    lessonNumber: 100 + def.n,
    kit: 'microbit-projects',
    board: def.level >= 3 ? 'v2' : 'v1',
    level: def.level,
    levelTitleVi: LEVEL_TITLE[def.level],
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
      socraticSystemPrompt: `Bạn là Gia sư AI SnapLab hướng dẫn Bài ${100 + def.n}: ${def.titleVi}. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh và không nói đáp án. ${def.guide}`,
      commonMistakes: def.mistakes,
    },
  };
}

export const MICROBIT_PROJECTS: LessonConfig[] = [
  project({
    n: 1,
    level: 2,
    titleVi: 'Sâu đo bò bằng servo',
    subtitleVi: 'Gắn servo vào lưng chú sâu bìa cứng, bấm nút A để sâu co lại rồi duỗi ra và bò lên phía trước',
    minutes: 25,
    concepts: ['Servo và góc quay', 'Sự kiện nút bấm', 'Chuyển động co duỗi'],
    hardware: [PART.servo('P0', 'khớp lưng của chú sâu'), PART.buttons('nút A ra lệnh cho sâu bò một bước')],
    blocks: ['snaplab_on_button_pressed', 'snaplab_servo_write_pin', 'snaplab_wait_ms', 'controls_repeat_ext'],
    win: atLeast('inchworm_steps', 3, 'Sâu bò được 3 bước: mỗi bước servo quay về 0° rồi duỗi ra 180°'),
    greeting: 'Chào con! Hôm nay mình làm một chú sâu đo biết bò. Con nghĩ chú sâu phải co lại và duỗi ra theo thứ tự nào?',
    guide:
      'Mục tiêu: khi nút A được bấm, servo chân P0 quay về 0°, chờ khoảng 500 ms, quay tới 180°, chờ tiếp 500 ms. Nếu học sinh quên khối chờ, hỏi xem servo có kịp quay tới nơi không.',
    mistakes: [
      { conditionCode: 'NO_WAIT', hintVi: 'Servo vừa nhận lệnh 0° đã nhận ngay lệnh 180°. Con nghĩ servo có kịp quay tới 0° không, cần thêm gì ở giữa?' },
      { conditionCode: 'ONE_ANGLE', hintVi: 'Sâu mới co lại mà chưa duỗi ra. Một bước bò cần servo quay tới mấy góc khác nhau?' },
      { conditionCode: 'WRONG_PIN', hintVi: 'Dây tín hiệu của servo đang kẹp vào vòng nào? Khối servo của con đã ghi đúng chân đó chưa?' },
    ],
  }),
  project({
    n: 2,
    level: 2,
    titleVi: 'Robot hộp sữa há miệng',
    subtitleVi: 'Robot hộp sữa dùng đèn LED để đo ánh sáng: trời tối thì há miệng, trời sáng thì ngậm miệng lại',
    minutes: 30,
    concepts: ['Cảm biến ánh sáng', 'Đổi khoảng giá trị', 'Hiệu chỉnh góc servo'],
    hardware: [
      PART.light('các đèn LED đo độ sáng từ 0 đến 255'),
      PART.led('vẽ biểu đồ cột độ sáng'),
      PART.servo('P0', 'kéo hàm của robot: 95° là há miệng, 175° là ngậm miệng'),
    ],
    blocks: ['snaplab_forever', 'snaplab_plot_bar_graph', 'snaplab_light_level', 'snaplab_servo_write_pin', 'snaplab_map_value'],
    win: atLeast('carton_mouth_ok', 1, 'Trời tối miệng robot mở ở khoảng 95°, trời sáng miệng ngậm ở khoảng 175°, màn hình vẽ biểu đồ ánh sáng'),
    greeting: 'Chào con! Robot hộp sữa của mình rất sợ tối. Con thử đoán xem: đèn LED trên micro:bit có thể đo được ánh sáng không?',
    guide:
      'Mục tiêu: trong vòng lặp mãi mãi, vẽ biểu đồ cột của mức ánh sáng (tối đa 255) và cho servo P0 quay tới mức ánh sáng đã đổi từ khoảng 0..255 sang 95..175 (95° há miệng, 175° ngậm miệng, đo được khi hiệu chỉnh). Nếu học sinh cho servo quay đúng bằng mức ánh sáng, hỏi xem góc 0° có làm rách miệng hộp không.',
    mistakes: [
      { conditionCode: 'RAW_LIGHT', hintVi: 'Mức ánh sáng đi từ 0 đến 255, còn miệng robot chỉ mở từ 95° đến 175°. Khối nào giúp con đổi khoảng số này sang khoảng số kia?' },
      { conditionCode: 'REVERSED', hintVi: 'Robot đang há miệng khi trời sáng! Con thử nghĩ xem hai số 95 và 175 nên đứng ở chỗ nào?' },
      { conditionCode: 'NO_LOOP', hintVi: 'Robot chỉ đo ánh sáng một lần lúc bắt đầu. Làm sao để nó đo đi đo lại liên tục?' },
    ],
  }),
  project({
    n: 3,
    level: 2,
    titleVi: 'Robot cù lét Ticklebot',
    subtitleVi: 'Chạm vào miếng giấy bạc là robot vẫy hai tay cười khúc khích, buông tay ra là robot đứng yên',
    minutes: 30,
    concepts: ['Cảm biến chạm tự làm', 'Lặp khi điều kiện còn đúng', 'Hai servo cùng lúc'],
    hardware: [
      PART.foil('P2', 'cái bụng có máu buồn của robot (micro:bit V1: tay kia chạm vòng GND)'),
      PART.servo('P0', 'tay trái của robot'),
      PART.servo('P1', 'tay phải của robot'),
    ],
    blocks: ['snaplab_on_start', 'snaplab_forever', 'controls_whileUntil', 'snaplab_pin_is_pressed', 'snaplab_servo_write_pin', 'snaplab_wait_ms'],
    win: inOrder('ticklebot_steps', ['TICKLE_WIGGLE', 'TICKLE_REST'], 'Chạm giấy bạc: hai tay robot vẫy qua lại; buông tay: robot đứng yên'),
    greeting: 'Chào con! Robot Ticklebot rất có máu buồn. Con nghĩ micro:bit làm sao biết có người đang chạm vào nó?',
    guide:
      'Mục tiêu: khi bắt đầu, đặt hai servo P0 và P1 về 135°. Trong vòng lặp mãi mãi: lặp khi chân P2 đang được chạm thì cho hai servo về 45°, chờ 250 ms, về 135°, chờ 250 ms. Trên micro:bit V1, tay kia phải chạm vòng GND thì mới đo được chạm.',
    mistakes: [
      { conditionCode: 'IF_NOT_WHILE', hintVi: 'Robot chỉ vẫy một lần dù con vẫn đang chạm. Khối nào giúp robot vẫy mãi chừng nào con còn chạm?' },
      { conditionCode: 'ONE_ARM', hintVi: 'Mới có một tay vẫy thôi! Tay còn lại nối vào chân nào, con đã ra lệnh cho nó chưa?' },
      { conditionCode: 'NO_TOUCH_V1', hintVi: 'Con đã chạm giấy bạc mà robot không cười? Trên micro:bit V1, dòng điện đi qua người con cần về tới vòng nào nữa?' },
    ],
  }),
  project({
    n: 4,
    level: 2,
    titleVi: 'Máy đo độ ẩm đất',
    subtitleVi: 'Cắm hai cây đinh vào chậu: đất càng ướt thì điện đi qua càng nhiều và biểu đồ trên micro:bit càng cao',
    minutes: 25,
    concepts: ['Đất ướt dẫn điện', 'Đọc tín hiệu analog', 'Biểu đồ cột'],
    hardware: [PART.nails('cắm xuống đất làm đầu dò độ ẩm'), PART.led('vẽ biểu đồ độ ẩm'), PART.buttons('nút A hiện số đo')],
    blocks: ['snaplab_forever', 'snaplab_plot_bar_graph', 'snaplab_analog_read_pin', 'snaplab_on_button_pressed', 'snaplab_show_number'],
    win: atLeast('soil_readings', 3, 'Đo đúng 3 chậu đất có độ ẩm khác nhau: bấm A để micro:bit đọc ra số'),
    greeting: 'Chào con! Cây cũng biết khát nước đấy. Con nghĩ đất khô và đất ướt, loại nào cho điện đi qua dễ hơn?',
    guide:
      'Mục tiêu: trong vòng lặp mãi mãi, vẽ biểu đồ cột của số đọc analog chân P0 với tối đa 1023; khi nút A được bấm, hiện số đọc analog chân P0. Đất ướt cho số lớn (gần 1023), đất khô cho số nhỏ.',
    mistakes: [
      { conditionCode: 'WRONG_MAX', hintVi: 'Biểu đồ lúc nào cũng đầy kín màn hình. Số đọc analog lớn nhất là bao nhiêu, con đã điền nó vào ô “tối đa” chưa?' },
      { conditionCode: 'NO_NUMBER', hintVi: 'Biểu đồ chỉ cho biết nhiều hay ít. Muốn biết con số chính xác, con cho micro:bit làm gì khi bấm A?' },
      { conditionCode: 'WRONG_PIN', hintVi: 'Cây đinh nối vào vòng nào thì micro:bit phải đọc chân đó. Khối đọc analog của con đang đọc chân nào?' },
    ],
  }),
  project({
    n: 5,
    level: 3,
    titleVi: 'Thanh chắn tàu hỏa',
    subtitleVi: 'Tàu che bóng cảm biến ánh sáng thì hai đèn đỏ nháy luân phiên và thanh chắn hạ xuống; tàu qua rồi thanh chắn lại mở',
    minutes: 40,
    concepts: ['Ngưỡng cảm biến', 'Biến đếm lùi', 'Hai vòng lặp chạy cùng lúc'],
    hardware: [
      PART.light('biết lúc tàu che bóng'),
      PART.ledOn('P1', 'đèn báo thứ nhất'),
      PART.ledOn('P2', 'đèn báo thứ hai'),
      PART.servo('P0', 'nâng hạ thanh chắn: 90° là mở, 180° là đóng'),
      PART.buttons('nút A hiện mức ánh sáng, nút B thử cho đèn nháy'),
    ],
    blocks: [
      'snaplab_on_start', 'snaplab_forever', 'controls_if', 'controls_whileUntil', 'logic_compare', 'snaplab_light_level',
      'snaplab_digital_write_pin', 'snaplab_servo_write_pin', 'snaplab_wait_ms', 'snaplab_on_button_pressed', 'snaplab_show_number', 'variables_set',
    ],
    win: inOrder('railway_steps', ['CROSSING_OPEN', 'TRAIN_WARNING', 'CROSSING_REOPEN'], 'Chưa có tàu: thanh chắn mở; tàu đến: đèn nháy luân phiên, thanh chắn đóng; tàu qua: thanh chắn mở lại'),
    greeting: 'Chào con! Ở chỗ đường ray cắt ngang đường phố, làm sao người đi đường biết tàu sắp đến?',
    guide:
      'Mục tiêu: dùng biến “số lần nháy”. Khi bắt đầu: servo P0 = 90. Vòng lặp mãi mãi thứ nhất: nếu mức ánh sáng < 40 thì số lần nháy = 5. Vòng lặp mãi mãi thứ hai: nếu số lần nháy > 0 thì servo P0 = 180, rồi lặp khi số lần nháy > 0: P1 = 1, P2 = 0, chờ 300 ms, P1 = 0, P2 = 1, chờ 300 ms, đổi số lần nháy thêm -1; nháy xong thì tắt hai đèn và servo P0 = 90. Nút A hiện mức ánh sáng để chọn ngưỡng, nút B đặt số lần nháy = 5 để thử.',
    mistakes: [
      { conditionCode: 'NEVER_DARK', hintVi: 'Tàu đã che cảm biến mà đèn không nháy. Con thử bấm A xem lúc bị che mức ánh sáng là bao nhiêu, rồi so với ngưỡng của con nhé?' },
      { conditionCode: 'SAME_TIME', hintVi: 'Hai đèn đang sáng cùng lúc. Muốn đèn nháy luân phiên thì lúc đèn P1 sáng, đèn P2 phải thế nào?' },
      { conditionCode: 'NEVER_OPEN', hintVi: 'Tàu đi qua rồi mà thanh chắn vẫn đóng. Sau khi nháy xong, con đã cho servo quay về góc mở chưa?' },
    ],
  }),
  project({
    n: 6,
    level: 3,
    titleVi: 'Cổng bấm giờ đo tốc độ xe',
    subtitleVi: 'Xe chạy qua hai cổng giấy bạc, micro:bit ghi lại hai thời điểm và tính xem xe đi giữa hai cổng hết bao nhiêu mili giây',
    minutes: 35,
    concepts: ['Đo thời gian', 'Biến lưu thời điểm', 'Tốc độ = quãng đường : thời gian'],
    hardware: [
      PART.foil('P0', 'cổng thứ nhất, xe có giấy bạc dưới gầm chạy qua thì nối mạch'),
      PART.foil('P1', 'cổng thứ hai'),
      PART.led('hiện kết quả đo'),
    ],
    blocks: ['snaplab_on_start', 'snaplab_show_leds', 'snaplab_on_pin_pressed', 'variables_set', 'snaplab_running_time', 'snaplab_show_number', 'math_arithmetic'],
    win: atLeast('gate_times_ok', 2, 'Đo đúng thời gian xe đi giữa hai cổng với 2 độ cao dốc khác nhau'),
    greeting: 'Chào con! Xe thả từ dốc cao hay dốc thấp sẽ chạy nhanh hơn? Mình cùng làm một máy đo để kiểm chứng nhé!',
    guide:
      'Mục tiêu: khi chân P0 được chạm, đặt biến t0 = thời gian chạy (ms) và hiện một cột đèn; khi chân P1 được chạm, đặt t1 = thời gian chạy rồi hiện số t1 - t0. Kết quả đúng khi lệch dưới 60 ms so với thời gian thật.',
    mistakes: [
      { conditionCode: 'SHOW_TIME', hintVi: 'Số hiện ra rất lớn và lần sau lại lớn hơn. Con đang hiện thời điểm xe qua cổng 2, hay khoảng thời gian giữa hai cổng?' },
      { conditionCode: 'SAME_GATE', hintVi: 'Hai cổng nối vào hai chân khác nhau. Mỗi khối “khi chân được chạm” của con đang nghe chân nào?' },
      { conditionCode: 'ORDER', hintVi: 'Kết quả là số âm! Phép trừ của con đang lấy thời điểm nào trừ thời điểm nào?' },
    ],
  }),
  project({
    n: 7,
    level: 3,
    titleVi: 'Máy tưới cây tự động',
    subtitleVi: 'Khi đất trong chậu khô, micro:bit quay servo nghiêng chai nước để tưới, tưới đủ thì dựng chai lên',
    minutes: 40,
    concepts: ['Tự động hóa', 'Ngưỡng độ ẩm', 'Servo làm theo cảm biến'],
    hardware: [
      PART.nails('đo độ ẩm của đất'),
      PART.servo('P2', 'nghiêng chai nước: 0° là đổ nước, 80° là dựng chai'),
      PART.led('biểu đồ độ ẩm và hình cái ô khi tưới'),
    ],
    blocks: [
      'snaplab_forever', 'snaplab_analog_read_pin', 'snaplab_plot_bar_graph', 'controls_if', 'logic_compare', 'snaplab_show_icon',
      'snaplab_servo_write_pin', 'snaplab_wait_ms', 'variables_set',
    ],
    win: inOrder('plant_steps', ['PLANT_DRY_WATERED', 'PLANT_WATER_STOPPED', 'PLANT_WATERED_AGAIN'], 'Đất khô: tự tưới; tưới xong: dựng chai lên; đất khô lần nữa: lại tự tưới'),
    greeting: 'Chào con! Nếu cả nhà đi vắng một tuần, ai sẽ tưới cây? Mình cùng làm một máy tự tưới nhé!',
    guide:
      'Mục tiêu: trong vòng lặp mãi mãi, đặt biến “độ ẩm” = đọc analog chân P0 và vẽ biểu đồ cột (tối đa 1023). Nếu độ ẩm < 500: hiện hình cái ô, servo P2 = 0 (đổ nước), chờ 3000 ms, servo P2 = 80 (dựng chai), chờ 3000 ms để nước thấm.',
    mistakes: [
      { conditionCode: 'NEVER_CLOSE', hintVi: 'Chai nước đổ mãi, chậu cây sắp thành ao rồi! Tưới một lúc xong, con cho servo làm gì?' },
      { conditionCode: 'WRONG_COMPARE', hintVi: 'Đất ướt sũng mà máy vẫn tưới. Con xem lại dấu so sánh: mình tưới khi độ ẩm nhỏ hơn hay lớn hơn 500?' },
      { conditionCode: 'NO_SOAK', hintVi: 'Máy tưới liên tục không nghỉ. Nước cần chút thời gian để thấm tới chỗ hai cây đinh, con thêm gì sau khi dựng chai?' },
    ],
  }),
  project({
    n: 8,
    level: 3,
    titleVi: 'Mô hình ba thể của nước',
    subtitleVi: 'Chạm giấy bạc để chọn môi trường lạnh, ấm hay rất nóng; micro:bit cho thấy nước đóng băng, tan chảy hay bay hơi',
    minutes: 40,
    concepts: ['Thể rắn, lỏng, khí', 'Nhiệt độ đông đặc 0°C và sôi 100°C', 'Nếu … nếu không thì'],
    hardware: [
      PART.foil('P0', 'môi trường RẤT NÓNG (120°C)'),
      PART.foil('P1', 'môi trường ẤM (25°C)'),
      PART.foil('P2', 'môi trường LẠNH (−20°C)'),
      PART.accel('lắc mạnh để làm nóng nước thêm'),
      PART.led('hiện thể của nước'),
    ],
    blocks: [
      'snaplab_on_start', 'variables_set', 'snaplab_on_pin_pressed', 'snaplab_show_text', 'snaplab_on_gesture', 'snaplab_show_icon',
      'snaplab_forever', 'controls_if', 'logic_compare', 'snaplab_clear_screen', 'snaplab_wait_ms',
    ],
    win: atLeast('matter_states', 3, 'Hiện đúng hình cho cả 3 thể: rắn (hình vuông), lỏng (cái ô), khí (bàn cờ)'),
    greeting: 'Chào con! Nước đá, nước và hơi nước thật ra là cùng một chất. Con nghĩ điều gì làm nước đổi từ thể này sang thể khác?',
    guide:
      'Mục tiêu (dùng độ C): hai biến “môi trường” và “nhiệt độ” bắt đầu bằng 25. Chạm P0: môi trường = 120 và hiện chữ KHI; chạm P1: môi trường = 25, hiện chữ LONG; chạm P2: môi trường = -20, hiện chữ RAN. Khi lắc: nhiệt độ thêm 50 và hiện hình tam giác. Vòng lặp mãi mãi: nếu nhiệt độ < môi trường thì nhiệt độ thêm 20, nếu không thì thêm -20; rồi nếu nhiệt độ < 0 hiện hình vuông, nếu không mà < 100 thì hiện cái ô, còn lại hiện bàn cờ; xóa màn hình, chờ 100 ms.',
    mistakes: [
      { conditionCode: 'NEVER_CHANGES', hintVi: 'Con đã chạm giấy bạc mà hình không đổi. Nhiệt độ của nước có tự đuổi theo nhiệt độ môi trường không, hay cần một vòng lặp làm việc đó?' },
      { conditionCode: 'WRONG_ORDER', hintVi: 'Nước đã 120 độ mà vẫn hiện cái ô. Con xem điều kiện nào đang được xét trước, và nước sôi ở bao nhiêu độ?' },
      { conditionCode: 'NO_CLEAR', hintVi: 'Hình cứ đứng yên nên khó thấy nước đang thay đổi. Con thử xóa màn hình rồi chờ một chút trong mỗi vòng lặp xem sao?' },
    ],
  }),
  project({
    n: 9,
    level: 3,
    titleVi: 'Quái vật uống sữa điều khiển từ xa',
    subtitleVi: 'Bấm nút A trên micro:bit của con, quái vật hộp sữa ở micro:bit thứ hai nhận tin radio và há miệng uống sữa',
    minutes: 35,
    concepts: ['Sóng radio', 'Nhóm radio', 'Hiệu chỉnh servo'],
    hardware: [
      PART.radio('hai micro:bit cùng nhóm thì nghe được nhau'),
      PART.buttons('nút A trên micro:bit thứ nhất gửi tin'),
      PART.servo('P0', 'kéo hàm quái vật, gắn ở micro:bit thứ hai'),
    ],
    blocks: [
      'snaplab_on_start', 'snaplab_on_button_pressed', 'snaplab_servo_write_pin', 'snaplab_wait_ms', 'snaplab_show_number', 'snaplab_show_text',
      'snaplab_radio_set_group', 'snaplab_radio_send_number', 'snaplab_on_radio_number',
    ],
    win: atLeast('monster_gulps', 3, 'Bấm A ở micro:bit thứ nhất, quái vật ở micro:bit thứ hai há miệng uống sữa 3 lần'),
    greeting: 'Chào con! Hai micro:bit có thể “nói chuyện” với nhau mà không cần dây. Con đoán xem chúng dùng gì để gửi tin?',
    guide:
      'Mục tiêu: cả hai micro:bit chạy cùng một chương trình. Khi bắt đầu: đặt nhóm radio 1. Khi nút A được bấm: radio gửi số 0. Khi radio nhận được số: servo P0 = 0, chờ 500 ms, servo P0 = 180, chờ 500 ms. Chương trình mẫu là bước hiệu chỉnh: nút A đưa servo tới 180°, nút B về 0°.',
    mistakes: [
      { conditionCode: 'DIFF_GROUP', hintVi: 'Micro:bit thứ hai không nghe thấy gì. Hai chiếc radio có đang ở cùng một nhóm không?' },
      { conditionCode: 'NO_HANDLER', hintVi: 'Tin đã gửi đi rồi, nhưng micro:bit thứ hai chưa biết phải làm gì khi nhận tin. Con cần khối nào để “nghe” radio?' },
      { conditionCode: 'NO_WAIT', hintVi: 'Miệng quái vật không nhúc nhích. Giữa lệnh há miệng và lệnh ngậm miệng, servo đã có đủ thời gian quay chưa?' },
    ],
  }),
  project({
    n: 10,
    level: 3,
    titleVi: 'Bạch tuộc Octobot nhảy múa',
    subtitleVi: 'Giữ nút A hoặc B để xoay xúc tu; chạm logo rồi vỗ tay thật to, bạch tuộc sẽ tự múa một điệu',
    minutes: 40,
    concepts: ['Servo quay liên tục 360°', 'Lặp khi đang giữ nút', 'Hàm tự đặt tên'],
    hardware: [
      PART.servo360('P1', 'quay các xúc tu của bạch tuộc'),
      PART.buttons('giữ A quay thuận, giữ B quay ngược'),
      PART.logo('chạm vào để bật chế độ nhảy múa'),
      PART.mic('nghe tiếng vỗ tay'),
    ],
    blocks: [
      'snaplab_forever', 'controls_whileUntil', 'snaplab_button_is_pressed', 'snaplab_servo_run_pin', 'snaplab_servo_stop_pin', 'controls_if',
      'logic_operation', 'snaplab_logo_is_pressed', 'logic_compare', 'snaplab_read_sound_level', 'procedures_defnoreturn', 'snaplab_wait_ms',
    ],
    win: inOrder('octobot_steps', ['OCTO_FORWARD', 'OCTO_BACKWARD', 'OCTO_DANCE'], 'Giữ A: quay thuận, buông ra thì dừng; giữ B: quay ngược; chạm logo và vỗ tay: bạch tuộc múa'),
    greeting: 'Chào con! Bạch tuộc có tám xúc tu. Servo thường chỉ quay được nửa vòng, vậy làm sao để xúc tu quay mãi được nhỉ?',
    guide:
      'Mục tiêu: trong vòng lặp mãi mãi: lặp khi nút A đang được nhấn thì servo 360° chân P1 chạy 100; sau đó dừng servo; lặp khi nút B đang được nhấn thì chạy -100; dừng servo. Nếu logo đang được chạm và mức âm thanh > 128 thì gọi hàm “múa”: chạy 100, chờ 4000 ms, dừng, chờ 1000 ms, chạy -100, chờ 4000 ms, dừng.',
    mistakes: [
      { conditionCode: 'NEVER_STOP', hintVi: 'Con buông nút rồi mà xúc tu vẫn quay. Sau vòng lặp “khi đang nhấn”, con cần thêm lệnh gì?' },
      { conditionCode: 'IF_INSTEAD', hintVi: 'Xúc tu chỉ giật một cái rồi đứng. Khối nào giữ cho servo quay chừng nào con còn giữ nút?' },
      { conditionCode: 'AND_OR', hintVi: 'Bạch tuộc múa cả khi con chỉ vỗ tay. Con muốn cần cả hai điều (chạm logo VÀ tiếng to) hay chỉ một trong hai?' },
    ],
  }),
  project({
    n: 11,
    level: 4,
    titleVi: 'Kỳ lân robot điều khiển bằng cử chỉ',
    subtitleVi: 'Nghiêng micro:bit tay cầm để gửi lệnh radio; kỳ lân ở micro:bit thứ hai nhận lệnh rồi chạy tới, rẽ trái, rẽ phải',
    minutes: 45,
    concepts: ['Điều khiển từ xa bằng radio', 'Cử chỉ của gia tốc kế', 'Rẽ bằng hai bánh khác tốc độ'],
    hardware: [
      PART.radio('tay cầm gửi số, kỳ lân nhận số'),
      PART.accel('ở micro:bit tay cầm: nhận ra nghiêng trái, nghiêng phải, cúi logo xuống'),
      PART.servo360('P0', 'bánh trái của kỳ lân (micro:bit thứ hai)'),
      PART.servo360('P1', 'bánh phải của kỳ lân'),
      PART.led('hiện mũi tên hướng chạy'),
    ],
    blocks: [
      'snaplab_on_start', 'snaplab_radio_set_group', 'snaplab_on_gesture', 'snaplab_on_button_pressed', 'snaplab_radio_send_number',
      'snaplab_on_radio_number', 'snaplab_radio_received_number', 'controls_if', 'logic_compare', 'snaplab_servo_run_pin', 'snaplab_servo_stop_pin',
      'snaplab_show_leds', 'snaplab_show_icon', 'snaplab_forever', 'variables_set',
    ],
    win: atLeast('unicorn_moves', 4, 'Kỳ lân làm được 4 việc theo lệnh radio: chạy tới, rẽ trái, rẽ phải và dừng lại'),
    greeting: 'Chào con! Muốn điều khiển một chú kỳ lân robot từ xa, tay cầm cần gửi gì và kỳ lân cần nghe gì?',
    guide:
      'Mục tiêu: hai micro:bit chạy cùng một chương trình, cùng nhóm radio 1. Tay cầm: khi logo hướng xuống gửi số 0 (tiến), khi nghiêng phải gửi 2, khi nghiêng trái gửi 3, khi bấm A+B gửi 4 (dừng). Kỳ lân: khi radio nhận được số, nếu số = 0 thì P0 và P1 cùng chạy 100; nếu = 3 (rẽ trái) thì P0 dừng, P1 chạy 100; nếu = 2 (rẽ phải) thì P0 chạy 100, P1 dừng; nếu = 4 thì dừng cả hai. Tốc độ dương là bánh lăn về phía trước.',
    mistakes: [
      { conditionCode: 'SAME_SPEED_TURN', hintVi: 'Kỳ lân đáng lẽ phải rẽ mà lại chạy thẳng. Muốn rẽ trái thì bánh nào phải quay chậm hơn?' },
      { conditionCode: 'WRONG_NUMBER', hintVi: 'Kỳ lân rẽ phải khi con nghiêng sang trái. Tay cầm gửi số mấy, và kỳ lân hiểu số đó là gì?' },
      { conditionCode: 'NO_STOP', hintVi: 'Kỳ lân chạy mãi không dừng. Lệnh dừng được gửi đi bằng cử chỉ nào, và kỳ lân làm gì khi nhận được nó?' },
    ],
  }),
  project({
    n: 12,
    level: 4,
    titleVi: 'Huấn luyện viên thể thao AI',
    subtitleVi: 'Micro:bit đeo tay dùng AI nhận ra con đang ném hay đá bóng, rồi gửi radio sang bảng điểm ở micro:bit thứ hai',
    minutes: 45,
    concepts: ['Học máy nhận dạng chuyển động', 'Gửi kết quả qua radio', 'Cộng điểm bằng biến'],
    hardware: [
      PART.accel('đo chuyển động của tay để AI nhận dạng'),
      PART.radio('gửi động tác sang bảng điểm'),
      PART.led('hiện hình động tác và số điểm'),
    ],
    blocks: [
      'snaplab_on_start', 'snaplab_radio_set_group', 'snaplab_on_ml_start', 'snaplab_show_icon', 'snaplab_radio_send_number',
      'snaplab_on_radio_number', 'snaplab_radio_received_number', 'controls_if', 'logic_compare', 'snaplab_show_number', 'variables_set',
    ],
    win: atLeast('trainer_count', 5, 'Bảng điểm ở micro:bit thứ hai đếm đúng ít nhất 5 động tác, có cả ném bóng và đá bóng'),
    greeting: 'Chào con! Một huấn luyện viên giỏi phải biết vận động viên vừa làm động tác gì. Micro:bit có thể học được điều đó không nhỉ?',
    guide:
      'Mục tiêu: hai micro:bit cùng nhóm radio 1. Khi AI nhận ra ném bóng: hiện hình người que, radio gửi số 1. Khi AI nhận ra đá bóng: hiện một hình khác, radio gửi số 2. Bảng điểm: khi radio nhận được số, đổi biến “điểm” thêm 1 rồi hiện số điểm. Động tác đứng yên không được tính. Trong mô phỏng mô hình AI đã được huấn luyện sẵn; với mạch thật con huấn luyện bằng micro:bit CreateAI.',
    mistakes: [
      { conditionCode: 'COUNT_STILL', hintVi: 'Bảng điểm cộng cả lúc con đứng yên. Động tác “đứng yên” có nên gửi điểm đi không?' },
      { conditionCode: 'NO_VARIABLE', hintVi: 'Bảng điểm chỉ hiện số vừa nhận chứ không cộng dồn. Con cần một chiếc hộp nhớ để giữ tổng điểm, đó là gì nhỉ?' },
      { conditionCode: 'SAME_BOARD', hintVi: 'Bảng điểm không đổi dù con ném bóng liên tục. Hai micro:bit đã ở cùng nhóm radio chưa?' },
    ],
  }),
];
