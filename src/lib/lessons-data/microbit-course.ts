import type { HardwareComponentType, LessonConfig, PortMapping } from './curriculum';
import { MICROBIT_COURSE_EXTRA } from './microbit-course-extra';

/**
 * The "Giáo trình micro:bit" lessons. Each one is an original Vietnamese activity inspired by the free lesson plans of the
 * Micro:bit Educational Foundation (microbit.org/teach, CC BY-SA 4.0); the credit is on the licence page.
 * They use only what is already on the board, so there is no wiring.
 */


const onboard = (component: HardwareComponentType, labelVi: string): PortMapping => ({
  port: 'ONBOARD',
  component,
  labelVi,
  cableType: 'Built-in',
  pinInfo: { microbit: component === 'onboard_led_matrix' ? '5x5 LED' : 'Không cần nối' },
});

const matrix = (what: string) => onboard('onboard_led_matrix', `Ma trận LED 5×5: ${what}`);

const BASE_LESSONS: LessonConfig[] = [
  {
    id: 'course-04',
    lessonNumber: 4,
    kit: 'microbit-course',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Nhập môn MakeCode',
    titleVi: 'Máy đếm bước chân',
    subtitleVi: 'Mỗi bước đi làm micro:bit rung lên, và con cho nó đếm số bước hiện trên đèn LED',
    estimatedMinutes: 20,
    steamConceptsVi: ['Biến đếm', 'Gia tốc kế và cú lắc', 'Cập nhật số liệu'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      onboard('onboard_accel', 'Gia tốc kế: có sẵn trong micro:bit, cảm nhận mỗi bước chân như một cú lắc'),
      matrix('hiện số bước đã đi'),
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_on_shake', 'snaplab_memory_add', 'snaplab_memory_get', 'snaplab_show_number'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Đi bộ trong mô phỏng: đèn LED phải hiện đúng số bước ở bước thứ 1, thứ 5 và thứ 10.',
      targetMetric: 'step_counter_check',
      operator: 'sequence',
      targetValue: ['STEP_1_SHOWN', 'STEP_5_SHOWN', 'STEP_10_SHOWN'],
    },
    aiTutor: {
      initialGreetingVi: 'Chào bạn! Hãy bấm "Bước một bước" vài lần và nhìn xem micro:bit ảo có đếm giúp con không nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 4: Máy đếm bước chân. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh. Dẫn học sinh tự nhận ra cần một "chỗ nhớ" tăng thêm 1 sau mỗi cú lắc, rồi mới hiện nó ra màn hình.',
      commonMistakes: [
        {
          conditionCode: 'ALWAYS_SHOWS_ONE',
          hintVi: 'Đèn cứ hiện số 1 mãi! Sau mỗi bước, con cần máy nhớ thêm gì để lần sau số lớn hơn lần trước?',
        },
        {
          conditionCode: 'NOTHING_SHOWN',
          hintVi: 'Máy đã nhớ số bước rồi, nhưng đèn vẫn tối. Con cho micro:bit "nói" con số đó ra màn hình bằng cách nào nhỉ?',
        },
      ],
    },
  },
  {
    id: 'course-05',
    lessonNumber: 5,
    kit: 'microbit-course',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Nhập môn MakeCode',
    titleVi: 'Đèn ngủ tự bật khi trời tối',
    subtitleVi: 'Cảm biến ánh sáng tự bật đèn khi phòng tối và tắt khi trời sáng',
    estimatedMinutes: 20,
    steamConceptsVi: ['Cảm biến ánh sáng', 'Điều kiện nếu – thì – ngược lại', 'Ngưỡng'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      onboard('onboard_light', 'Cảm biến ánh sáng: có sẵn, đo độ sáng bằng chính các đèn LED'),
      matrix('bật sáng hết khi là đèn ngủ, tắt hết khi trời sáng'),
    ],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_read_light', 'controls_if', 'logic_compare', 'snaplab_show_icon'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Khi phòng tối thì đèn ngủ sáng; khi phòng sáng lại thì đèn ngủ tắt.',
      targetMetric: 'nightlight_cycle',
      operator: 'sequence',
      targetValue: ['NIGHT_LAMP_ON', 'DAY_LAMP_OFF'],
    },
    aiTutor: {
      initialGreetingVi: 'Hãy kéo thanh ánh sáng từ sáng sang tối và quan sát đèn ngủ nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 5: Đèn ngủ. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không nói sẵn ngưỡng. Dẫn học sinh tự đọc số đo lúc tối và lúc sáng để chọn ngưỡng, và nhớ rằng đèn phải có cả nhánh tắt.',
      commonMistakes: [
        {
          conditionCode: 'LAMP_NEVER_OFF',
          hintVi: 'Trời sáng rồi mà đèn ngủ vẫn sáng! Khi điều kiện "trời tối" không đúng nữa, con muốn đèn làm gì?',
        },
        {
          conditionCode: 'THRESHOLD_TOO_LOW',
          hintVi: 'Phòng đã khá tối mà đèn chưa bật. Con nhìn số đo ánh sáng lúc tối rồi chọn mốc cao hơn thử xem?',
        },
      ],
    },
  },
  {
    id: 'course-06',
    lessonNumber: 6,
    kit: 'microbit-course',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Nhập môn MakeCode',
    titleVi: 'Oẳn tù tì với micro:bit',
    subtitleVi: 'Lắc micro:bit để chọn ngẫu nhiên búa, bao hoặc kéo, rồi thách đấu với bạn',
    estimatedMinutes: 20,
    steamConceptsVi: ['Số ngẫu nhiên', 'Rẽ nhánh nhiều lựa chọn', 'Biến nhớ'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [onboard('onboard_accel', 'Gia tốc kế: có sẵn, biết khi con lắc'), matrix('hiện búa ✊, bao ✋ hoặc kéo ✌')],
    defaultBlocklyBlocks: [
      'snaplab_forever', 'snaplab_on_shake', 'snaplab_random_int', 'snaplab_memory_set', 'snaplab_memory_get',
      'controls_if', 'logic_compare', 'snaplab_show_icon',
    ],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Lắc nhiều lần cho đến khi micro:bit đã hiện đủ cả 3 hình: búa, bao và kéo.',
      targetMetric: 'distinct_rps_icons',
      operator: '>=',
      targetValue: 3,
    },
    aiTutor: {
      initialGreetingVi: 'Sẵn sàng thách đấu chưa? Lắc micro:bit ảo và xem nó ra hình gì nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 6: Oẳn tù tì. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh. Dẫn học sinh nhận ra số ngẫu nhiên 1 đến 3 phải được đổi thành đúng 3 hình, mỗi số một hình.',
      commonMistakes: [
        {
          conditionCode: 'ONLY_TWO_SHAPES',
          hintVi: 'Lắc mãi mà chỉ ra hai hình! Oẳn tù tì có mấy lựa chọn, và con đã cho mỗi lựa chọn một số riêng chưa?',
        },
        {
          conditionCode: 'RANDOM_RANGE_WRONG',
          hintVi: 'Có lúc micro:bit không hiện hình nào cả. Con thử xem số ngẫu nhiên nhỏ nhất và lớn nhất có khớp với số hình không?',
        },
      ],
    },
  },
  {
    id: 'course-10',
    lessonNumber: 10,
    kit: 'microbit-course',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Nhập môn MakeCode',
    titleVi: 'Thẻ từ vựng điện tử',
    subtitleVi: 'Bấm nút để hiện một hình, chờ hai giây, rồi hiện chữ cái của từ đó',
    estimatedMinutes: 25,
    steamConceptsVi: ['Trình tự lệnh', 'Lệnh chờ', 'Sự kiện nút A, nút B'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [onboard('onboard_button', 'Nút A và nút B: chọn thẻ nào'), matrix('hiện hình, rồi hiện chữ cái đầu của từ')],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_on_button_pressed', 'snaplab_show_icon', 'snaplab_wait_seconds', 'snaplab_show_text'],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Làm ít nhất 2 thẻ: bấm nút thì hiện một hình, chờ ít nhất 1 giây, rồi hiện chữ cái. Hai thẻ phải dùng hai hình khác nhau.',
      targetMetric: 'flashcard_pairs',
      operator: '>=',
      targetValue: 2,
    },
    aiTutor: {
      initialGreetingVi: 'Thẻ giấy của con đâu rồi? Hôm nay mình làm thẻ điện tử, bấm nút ảo để thử nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 10: Thẻ từ vựng. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh. Dẫn học sinh nhận ra phải chờ giữa hình và chữ để bạn kịp đoán, và mỗi nút làm một thẻ riêng.',
      commonMistakes: [
        {
          conditionCode: 'NO_PAUSE',
          hintVi: 'Hình vừa hiện đã bị chữ che mất, bạn nào kịp đoán! Con cần thêm khối nào ở giữa để bạn có thời gian suy nghĩ?',
        },
        {
          conditionCode: 'SAME_PICTURE',
          hintVi: 'Hai nút của con hiện cùng một hình rồi! Con đổi hình của thẻ thứ hai thành hình gì khác nhỉ?',
        },
      ],
    },
  },
  {
    id: 'course-11',
    lessonNumber: 11,
    kit: 'microbit-course',
    board: 'v1',
    level: 1,
    levelTitleVi: 'Cấp độ 1: Nhập môn MakeCode',
    titleVi: 'Núi lửa phun trào',
    subtitleVi: 'Ghép 4 hình để núi lửa lớn dần rồi phun, và cho nó phun lặp đi lặp lại',
    estimatedMinutes: 25,
    steamConceptsVi: ['Hoạt ảnh nhiều khung hình', 'Vòng lặp', 'Phân rã bài toán'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [matrix('chiếu lần lượt 4 khung hình núi lửa')],
    defaultBlocklyBlocks: ['controls_repeat_ext', 'snaplab_show_icon', 'snaplab_wait_ms', 'snaplab_forever'],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Chiếu đủ 4 khung núi lửa theo thứ tự 1, 2, 3, 4 và lặp lại để núi lửa phun ít nhất 2 lần.',
      targetMetric: 'volcano_eruptions',
      operator: '>=',
      targetValue: 2,
    },
    aiTutor: {
      initialGreetingVi: 'Núi lửa đang ngủ say. Con hãy đánh thức nó bằng một chuỗi hình ảnh nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 11: Núi lửa phun trào. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh. Dẫn học sinh chia việc thành các khung hình nhỏ, thêm lệnh chờ giữa các khung và dùng vòng lặp thay vì chép lại nhiều lần.',
      commonMistakes: [
        {
          conditionCode: 'FRAMES_TOO_FAST',
          hintVi: 'Các hình chạy vụt qua, mắt không kịp nhìn! Giữa hai khung hình con cần thêm khối nào?',
        },
        {
          conditionCode: 'FRAMES_OUT_OF_ORDER',
          hintVi: 'Núi lửa phun trước rồi mới lớn lên à? Con thử xếp lại các khung theo thứ tự núi lửa lớn dần xem sao?',
        },
      ],
    },
  },
  {
    id: 'course-12',
    lessonNumber: 12,
    kit: 'microbit-course',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ bản mở rộng',
    titleVi: 'Máy chọn hoạt động cho cả nhà',
    subtitleVi: 'Bấm nút A để micro:bit rút thăm một trong 4 hoạt động thể dục',
    estimatedMinutes: 25,
    steamConceptsVi: ['Nút bấm là sự kiện', 'Số ngẫu nhiên có giới hạn', 'Bảng mã số'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [onboard('onboard_button', 'Nút A và nút B: có sẵn ở hai bên màn hình'), matrix('hiện số của hoạt động được chọn')],
    defaultBlocklyBlocks: ['snaplab_forever', 'snaplab_on_button_pressed', 'snaplab_random_int', 'snaplab_show_number'],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Bấm A nhiều lần: micro:bit phải rút ra đủ 4 hoạt động (số 1 đến 4) và không bao giờ ra số nào khác.',
      targetMetric: 'activity_picker_values',
      operator: '>=',
      targetValue: 4,
    },
    aiTutor: {
      initialGreetingVi: 'Cả nhà đang chờ con rút thăm! Bấm nút A ảo vài lần xem hoạt động nào hiện ra nhé.',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 12: Máy chọn hoạt động. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh. Dẫn học sinh nhận ra bảng có 4 hoạt động nên số ngẫu nhiên phải chạy từ 1 đến 4, và việc rút thăm xảy ra khi bấm nút A.',
      commonMistakes: [
        {
          conditionCode: 'NUMBER_OUT_OF_TABLE',
          hintVi: 'Máy vừa rút ra số không có trong bảng hoạt động! Bảng của nhà mình có bao nhiêu hoạt động, nhỏ nhất là số mấy?',
        },
        {
          conditionCode: 'WRONG_BUTTON',
          hintVi: 'Con bấm A mà máy chẳng phản ứng gì. Khối "Khi nhấn nút" của con đang chờ nút nào vậy?',
        },
      ],
    },
  },
  {
    id: 'course-14',
    lessonNumber: 14,
    kit: 'microbit-course',
    board: 'v2',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ bản mở rộng',
    titleVi: 'Đàn nghiêng: nhạc theo cử chỉ',
    subtitleVi: 'Nghiêng micro:bit sang trái, sang phải hoặc để phẳng để phát ba nốt nhạc khác nhau',
    estimatedMinutes: 25,
    steamConceptsVi: ['Gia tốc kế và góc nghiêng', 'Rẽ nhánh nhiều trường hợp', 'Tần số âm thanh'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [
      onboard('onboard_accel', 'Gia tốc kế: có sẵn, đo góc nghiêng trái phải'),
      onboard('onboard_buzzer', 'Loa: có sẵn trên micro:bit V2, phát nốt nhạc'),
    ],
    defaultBlocklyBlocks: [
      'snaplab_forever', 'snaplab_read_tilt_x', 'controls_if', 'logic_compare', 'logic_operation', 'snaplab_play_tone_hz', 'snaplab_wait_ms',
    ],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Nghiêng trái, nghiêng phải và để phẳng sao cho micro:bit phát ra ít nhất 3 nốt nhạc khác nhau (trong khoảng 262–523 Hz).',
      targetMetric: 'distinct_tones_played',
      operator: '>=',
      targetValue: 3,
    },
    aiTutor: {
      initialGreetingVi: 'Hãy kéo thanh nghiêng sang trái rồi sang phải, xem số đo góc thay đổi thế nào nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 14: Đàn nghiêng. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không nói sẵn mốc góc. Dẫn học sinh tự đo góc khi nghiêng trái, phải rồi viết điều kiện cho từng nốt, nhớ mỗi nốt cần một điều kiện riêng.',
      commonMistakes: [
        {
          conditionCode: 'ONE_NOTE_ONLY',
          hintVi: 'Nghiêng thế nào cũng chỉ ra một nốt! Con có bao nhiêu trường hợp: nghiêng trái, nghiêng phải, và điều gì nữa?',
        },
        {
          conditionCode: 'TONE_OUT_OF_RANGE',
          hintVi: 'Nốt này chói tai quá, ngoài tầm nhạc của bài. Con thử chọn tần số nằm giữa 262 và 523 Hz nhé?',
        },
      ],
    },
  },
  {
    id: 'course-16',
    lessonNumber: 16,
    kit: 'microbit-course',
    board: 'v1',
    level: 2,
    levelTitleVi: 'Cấp độ 2: Cơ bản mở rộng',
    titleVi: 'Săn nhiệt độ cao nhất',
    subtitleVi: 'Đem micro:bit đi 3 nơi và nhờ nó nhớ giúp nơi nóng nhất',
    estimatedMinutes: 30,
    steamConceptsVi: ['Cảm biến nhiệt độ', 'So sánh với giá trị đã nhớ', 'Ghi dữ liệu'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [onboard('light_temp_combo', 'Cảm biến nhiệt độ: có sẵn trong chip micro:bit'), matrix('hiện nhiệt độ cao nhất đã đo được')],
    defaultBlocklyBlocks: [
      'snaplab_forever', 'snaplab_read_temp', 'controls_if', 'logic_compare', 'snaplab_memory_set', 'snaplab_memory_get',
      'snaplab_show_number', 'snaplab_wait_seconds',
    ],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Đi qua cả 3 nơi. Khi đã rời khỏi nơi nóng nhất, đèn LED vẫn phải hiện nhiệt độ cao nhất đã đo.',
      targetMetric: 'max_temp_held',
      operator: '>=',
      targetValue: 1,
    },
    aiTutor: {
      initialGreetingVi: 'Hôm nay con là nhà khoa học đo nhiệt độ! Hãy bấm đi qua từng nơi và xem số đo thay đổi nhé.',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 16: Săn nhiệt độ cao nhất. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh. Dẫn học sinh nhận ra cần một chỗ nhớ giữ số cao nhất, và chỉ cập nhật chỗ nhớ khi số đo mới lớn hơn số đang nhớ.',
      commonMistakes: [
        {
          conditionCode: 'SHOWS_CURRENT_ONLY',
          hintVi: 'Rời khỏi nơi nóng, số trên đèn cũng giảm theo! Máy cần giữ lại điều gì để không quên số lớn nhất?',
        },
        {
          conditionCode: 'ALWAYS_OVERWRITES',
          hintVi: 'Chỗ nhớ của con bị ghi đè lần nào cũng được. Khi nào mới nên thay số đang nhớ bằng số mới đo?',
        },
      ],
    },
  },
  {
    id: 'course-28',
    lessonNumber: 28,
    kit: 'microbit-course',
    board: 'v2',
    level: 4,
    levelTitleVi: 'Cấp độ 4: Trung cấp, tư duy máy tính và an ninh mạng',
    titleVi: 'Máy tạo mật khẩu 4 số',
    subtitleVi: 'Bấm nút A để micro:bit đọc ra một mã PIN 4 số ngẫu nhiên, mỗi lần một mã mới',
    estimatedMinutes: 30,
    steamConceptsVi: ['Mật khẩu mạnh', 'Vòng lặp có đếm', 'Số ngẫu nhiên'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [onboard('onboard_button', 'Nút A: bấm để tạo mật khẩu mới'), matrix('hiện lần lượt từng chữ số của mã PIN')],
    defaultBlocklyBlocks: [
      'snaplab_forever', 'snaplab_on_button_pressed', 'controls_repeat_ext', 'snaplab_random_int', 'snaplab_show_number', 'snaplab_wait_seconds',
    ],
    winCondition: {
      type: 'hardware_telemetry',
      descriptionVi: 'Mỗi lần bấm A, micro:bit phải đọc ra đúng 4 chữ số (từ 0 đến 9). Bấm nhiều lần phải ra các mã khác nhau.',
      targetMetric: 'password_generator_ok',
      operator: '>=',
      targetValue: 1,
    },
    aiTutor: {
      initialGreetingVi: 'Mật khẩu dễ đoán thì kẻ xấu đoán ra ngay! Bấm nút A ảo để xem máy của con tạo mã thế nào nhé.',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 28: Máy tạo mật khẩu. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không viết hộ khối lệnh. Dẫn học sinh nhận ra việc "chọn một số ngẫu nhiên rồi hiện ra" phải lặp đúng 4 lần và cần chờ để người dùng kịp đọc.',
      commonMistakes: [
        {
          conditionCode: 'PIN_TOO_SHORT',
          hintVi: 'Mã PIN của con ngắn hơn 4 số! Việc chọn một chữ số cần lặp lại mấy lần để đủ mã?',
        },
        {
          conditionCode: 'DIGIT_OUT_OF_RANGE',
          hintVi: 'Có chữ số lớn hơn 9 trong mã! Một chữ số nhỏ nhất và lớn nhất là mấy nhỉ?',
        },
      ],
    },
  },
  {
    id: 'course-29',
    lessonNumber: 29,
    kit: 'microbit-course',
    board: 'v2',
    level: 4,
    levelTitleVi: 'Cấp độ 4: Trung cấp, tư duy máy tính và an ninh mạng',
    titleVi: 'Mật mã Caesar',
    subtitleVi: 'Dịch mỗi chữ cái đi 3 bước để biến "HELLO" thành mật thư KHOOR',
    estimatedMinutes: 30,
    steamConceptsVi: ['Mật mã hóa', 'Khóa bí mật', 'Thuật toán dịch chữ'],
    simulationType: 'ui-motion',
    requiresLegoAssembly: false,
    hardwarePorts: [matrix('hiện từng chữ cái của mật thư')],
    defaultBlocklyBlocks: ['snaplab_show_shifted_letter', 'snaplab_wait_seconds'],
    winCondition: {
      type: 'sequence_complete',
      descriptionVi: 'Mã hóa từ HELLO bằng khóa 3: hiện lần lượt các chữ K, H, O, O, R, mỗi chữ cách nhau một nhịp chờ.',
      targetMetric: 'caesar_hello',
      operator: 'sequence',
      targetValue: ['CAESAR_K', 'CAESAR_KH', 'CAESAR_KHO', 'CAESAR_KHOO', 'CAESAR_KHOOR'],
    },
    aiTutor: {
      initialGreetingVi: 'Julius Caesar từng dùng mật mã này để gửi thư kín. Con thử mã hóa chữ đầu tiên nhé!',
      socraticSystemPrompt:
        'Bạn là Gia sư AI SnapLab hướng dẫn Bài 29: Mật mã Caesar. Chỉ hỏi gợi mở bằng tiếng Việt, tối đa 2 câu, không đọc sẵn mật thư. Dẫn học sinh tự đếm: H đứng sau mấy chữ cái thì ra chữ mới, và dịch đúng cùng một số bước cho mọi chữ.',
      commonMistakes: [
        {
          conditionCode: 'WRONG_SHIFT',
          hintVi: 'Chữ vừa hiện chưa đúng mật thư. Từ H, con đếm tới 3 chữ cái tiếp theo trong bảng chữ cái xem ra chữ nào?',
        },
        {
          conditionCode: 'NO_WAIT',
          hintVi: 'Các chữ hiện nhanh quá, người nhận đọc không kịp! Giữa hai chữ con nên thêm khối gì?',
        },
      ],
    },
  },
];

/** All lessons of the course in roadmap order (the number of a lesson is its place in the course). */
export const MICROBIT_COURSE: LessonConfig[] = [...BASE_LESSONS, ...MICROBIT_COURSE_EXTRA].sort((a, b) => a.lessonNumber - b.lessonNumber);
