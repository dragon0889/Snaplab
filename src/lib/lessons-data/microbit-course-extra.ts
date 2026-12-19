import type { LessonConfig } from './curriculum';
import { PARTS, atLeast, course, inOrder } from './course-factory';

/**
 * The rest of the "Giáo trình micro:bit": one lesson for each activity of the roadmap that works on a bare micro:bit.
 * Lessons 4, 5, 6, 10, 11, 12, 14, 16, 28 and 29 live in microbit-course.ts.
 */
export const MICROBIT_COURSE_EXTRA: LessonConfig[] = [
  // ---- Level 1: MakeCode basics ----
  course({
    n: 1, titleVi: 'Bảng tên nhảy chữ', subtitleVi: 'Gõ tên của con, micro:bit sẽ hiện từng chữ cái một trên màn hình LED',
    minutes: 15, concepts: ['Chương trình đầu tiên', 'Đầu ra: màn hình LED', 'Chuỗi chữ'],
    hardware: [PARTS.led('hiện tên của con')], blocks: ['snaplab_show_text'],
    win: atLeast('name_text_len', 3, 'Cho micro:bit hiện một cái tên có ít nhất 3 chữ cái (ví dụ tên của con).'),
    greeting: 'Chào bạn! Hôm nay micro:bit sẽ biết nói tên của con. Con thử ghép khối đầu tiên nhé!',
    guide: 'Dẫn học sinh tìm khối hiện chữ và tự gõ tên của mình vào ô chữ.',
    mistakes: [
      { conditionCode: 'ONE_LETTER_ONLY', hintVi: 'Màn hình mới hiện một chữ thôi! Tên của con có mấy chữ cái, và con đã gõ hết vào ô chưa?' },
      { conditionCode: 'NOTHING_SHOWN', hintVi: 'Màn hình vẫn tối. Con đã gắn khối hiện chữ vào chương trình chưa?' },
    ],
  }),
  course({
    n: 2, titleVi: 'Trái tim đập', subtitleVi: 'Ghép hai hình tim to và nhỏ để trái tim đập thình thịch',
    minutes: 20, concepts: ['Trình tự', 'Vòng lặp', 'Hoạt ảnh'],
    hardware: [PARTS.led('hiện tim to rồi tim nhỏ')], blocks: ['snaplab_forever', 'snaplab_show_icon', 'snaplab_wait_ms'],
    win: atLeast('heart_beats', 4, 'Cho trái tim đập ít nhất 4 nhịp: tim nhỏ rồi tim to, lặp đi lặp lại.'),
    greeting: 'Tim con đập thế nào thì tim micro:bit cũng đập như vậy! Hãy thử ghép hai hình tim nhé.',
    guide: 'Dẫn học sinh nhận ra cần hai hình khác nhau, một lệnh chờ giữa chúng và vòng lặp để tim đập mãi.',
    mistakes: [
      { conditionCode: 'ONLY_ONCE', hintVi: 'Tim chỉ đập một lần rồi dừng! Con cần khối nào để chương trình lặp lại mãi?' },
      { conditionCode: 'TOO_FAST', hintVi: 'Tim nháy nhanh quá, mắt không thấy gì cả! Giữa hai hình con nên thêm khối nào?' },
    ],
  }),
  course({
    n: 3, titleVi: 'Huy hiệu cảm xúc', subtitleVi: 'Bấm nút A để vui, bấm nút B để buồn',
    minutes: 15, concepts: ['Đầu vào: nút bấm', 'Đầu ra: hình trên LED', 'Sự kiện'],
    hardware: [PARTS.buttons('chọn cảm xúc'), PARTS.led('hiện mặt cười hoặc mặt buồn')],
    blocks: ['snaplab_on_button_pressed', 'snaplab_show_icon', 'snaplab_forever'],
    win: atLeast('emotion_icons', 2, 'Làm cho nút A hiện một hình, nút B hiện một hình khác.'),
    greeting: 'Hôm nay con vui hay buồn? Hãy dạy micro:bit thể hiện cảm xúc bằng hai nút bấm nhé!',
    guide: 'Dẫn học sinh nhận ra mỗi nút cần một khối "Khi nhấn nút" riêng, chọn đúng nút A hoặc B.',
    mistakes: [
      { conditionCode: 'SAME_BUTTON', hintVi: 'Cả hai khối đều chờ cùng một nút! Con thử đổi nút ở một khối xem sao?' },
      { conditionCode: 'SAME_ICON', hintVi: 'Hai nút đang hiện cùng một hình. Cảm xúc thứ hai của con trông thế nào?' },
    ],
  }),
  course({
    n: 7, titleVi: 'Chú cá bơi', subtitleVi: 'Hai khung hình luân phiên làm chú cá vẫy đuôi bơi mãi',
    minutes: 20, concepts: ['Hoạt ảnh động vật', 'Khung hình', 'Vòng lặp'],
    hardware: [PARTS.led('hiện chú cá vẫy đuôi')], blocks: ['snaplab_forever', 'snaplab_show_icon', 'snaplab_wait_ms'],
    win: atLeast('fish_swims', 6, 'Cho chú cá vẫy đuôi ít nhất 6 lần bằng cách đổi qua lại giữa cá 1 và cá 2.'),
    greeting: 'Chú cá nhỏ muốn bơi! Con hãy giúp cá vẫy đuôi bằng hai hình nhé.',
    guide: 'Dẫn học sinh nhận ra hoạt ảnh là các hình khác nhau nối tiếp, mỗi hình cách nhau một khoảng chờ vừa đủ nhìn.',
    mistakes: [
      { conditionCode: 'ONE_FRAME', hintVi: 'Cá cứ đứng yên! Một con cá vẫy đuôi cần mấy hình khác nhau?' },
      { conditionCode: 'NO_LOOP', hintVi: 'Cá vẫy đúng một lần rồi dừng. Con muốn cá bơi mãi thì cần khối nào?' },
    ],
  }),
  course({
    n: 8, titleVi: 'Bộ đếm rác nhặt được', subtitleVi: 'Nút A đếm thêm một món rác, nút B đưa bộ đếm về 0',
    minutes: 20, concepts: ['Bộ đếm', 'Biến nhớ', 'Đặt lại giá trị'],
    hardware: [PARTS.buttons('A cộng thêm, B đặt lại'), PARTS.led('hiện số món rác đã nhặt')],
    blocks: ['snaplab_on_button_pressed', 'snaplab_memory_add', 'snaplab_memory_set', 'snaplab_memory_get', 'snaplab_show_number', 'snaplab_forever'],
    win: inOrder('trash_counter', ['TRASH_5_COUNTED', 'TRASH_RESET'], 'Nhặt 5 món rác (bấm A 5 lần) và thấy đèn hiện 5, rồi bấm B để đưa số đếm về 0.'),
    greeting: 'Cả lớp đang dọn sân trường! Hãy giúp micro:bit đếm xem đã nhặt được bao nhiêu món rác nhé.',
    guide: 'Dẫn học sinh dùng số nhớ làm bộ đếm: nút A cộng 1 rồi hiện số, nút B gán lại số nhớ về 0.',
    mistakes: [
      { conditionCode: 'COUNT_NOT_SHOWN', hintVi: 'Bộ đếm đã nhớ rồi mà đèn không đổi. Sau khi cộng thêm, con cần cho micro:bit làm gì nữa?' },
      { conditionCode: 'RESET_MISSING', hintVi: 'Bấm B mà số vẫn y nguyên. Muốn đếm lại từ đầu thì số nhớ phải trở về số mấy?' },
    ],
  }),
  course({
    n: 9, titleVi: 'Tranh bầu trời một ngày', subtitleVi: 'Viết thuật toán vẽ bức tranh: mặt trời, mặt trăng, rồi lại mặt trời',
    minutes: 20, concepts: ['Thuật toán', 'Thứ tự các bước', 'Nghệ thuật số'],
    hardware: [PARTS.led('vẽ tranh bằng các hình có sẵn')], blocks: ['snaplab_show_icon', 'snaplab_wait_seconds'],
    win: inOrder('sky_picture', ['ART_SUN', 'ART_MOON', 'ART_BACK'], 'Hiện mặt trời, chờ một lát, hiện mặt trăng, chờ một lát, rồi quay lại mặt trời.'),
    greeting: 'Con hãy làm họa sĩ cho micro:bit: một ngày trôi qua từ sáng đến tối rồi sáng lại!',
    guide: 'Dẫn học sinh viết từng bước theo đúng thứ tự và nhận ra mỗi tranh cần được giữ trên màn hình một lúc.',
    mistakes: [
      { conditionCode: 'NO_PAUSE', hintVi: 'Các tranh hiện vụt qua nhau! Giữa hai tranh con cần thêm khối nào?' },
      { conditionCode: 'WRONG_ORDER', hintVi: 'Thứ tự các tranh chưa giống một ngày. Sáng rồi đến buổi nào, và cuối cùng thì sao?' },
    ],
  }),

  // ---- Level 2: wider basics ----
  course({
    n: 13, titleVi: 'Thử tài bảng cửu chương', subtitleVi: 'Mỗi lần bấm A, micro:bit đố con một phép nhân ngẫu nhiên',
    minutes: 25, concepts: ['Biến và phép tính', 'Số ngẫu nhiên', 'Bảng cửu chương'],
    hardware: [PARTS.buttons('bấm A để ra đề'), PARTS.led('hiện kết quả phép nhân')],
    blocks: ['snaplab_on_button_pressed', 'snaplab_random_int', 'math_arithmetic', 'snaplab_show_number', 'snaplab_forever'],
    win: atLeast('times_table_products', 3, 'Bấm A nhiều lần: micro:bit hiện tích của hai số ngẫu nhiên từ 2 đến 9, ít nhất 3 kết quả khác nhau.'),
    greeting: 'Con có giỏi bảng cửu chương không? Hãy làm một máy ra đề cho cả lớp nhé!',
    guide: 'Dẫn học sinh nhận ra cần nhân hai số ngẫu nhiên độc lập, mỗi số từ 2 đến 9.',
    mistakes: [
      { conditionCode: 'SAME_PRODUCT', hintVi: 'Kết quả cứ lặp lại! Hai số trong phép nhân của con có thay đổi mỗi lần bấm không?' },
      { conditionCode: 'OUT_OF_TABLE', hintVi: 'Có kết quả không nằm trong bảng cửu chương 2 đến 9. Con kiểm tra lại khoảng của hai số ngẫu nhiên nhé?' },
    ],
  }),
  course({
    n: 15, board: 'v2', titleVi: 'Phát giai điệu', subtitleVi: 'Bấm nút A để micro:bit chơi một đoạn nhạc ngắn',
    minutes: 25, concepts: ['Dãy lệnh có thứ tự', 'Tần số và nốt nhạc', 'Nhịp'],
    hardware: [PARTS.buttons('bấm A để phát nhạc'), PARTS.buzzer('chơi giai điệu')],
    blocks: ['snaplab_on_button_pressed', 'snaplab_play_tone_hz', 'snaplab_wait_ms', 'snaplab_forever'],
    win: atLeast('melody_notes', 5, 'Bấm A: micro:bit chơi ít nhất 5 nốt nhạc liên tiếp, có nốt cao nốt thấp.'),
    greeting: 'Con muốn micro:bit chơi bài gì? Hãy xếp từng nốt nhạc theo thứ tự nhé!',
    guide: 'Dẫn học sinh xếp mỗi nốt là một khối âm thanh kèm một khoảng chờ, và nhận ra nốt cao hơn có tần số lớn hơn.',
    mistakes: [
      { conditionCode: 'NOTES_MERGE', hintVi: 'Các nốt nghe dính vào nhau thành một! Giữa hai nốt con cần thêm khối nào?' },
      { conditionCode: 'ONE_NOTE', hintVi: 'Giai điệu chỉ có một nốt. Làm sao để nốt tiếp theo cao hoặc thấp hơn nốt trước?' },
    ],
  }),
  course({
    n: 17, titleVi: 'Trợ lý thời tiết bỏ túi', subtitleVi: 'Nút A đọc nhiệt độ, nút B đọc độ sáng, như một chiếc trợ lý số',
    minutes: 25, concepts: ['Dữ liệu từ cảm biến', 'Đầu vào và đầu ra', 'Trợ lý số'],
    hardware: [PARTS.buttons('A hỏi nhiệt độ, B hỏi độ sáng'), PARTS.temp('đo nhiệt độ'), PARTS.light('đo độ sáng'), PARTS.led('hiện số đo')],
    blocks: ['snaplab_on_button_pressed', 'snaplab_read_temp', 'snaplab_read_light', 'snaplab_show_number', 'snaplab_forever'],
    win: inOrder('weather_assistant', ['ASSIST_TEMP_OK', 'ASSIST_LIGHT_OK'], 'Bấm A thì hiện đúng nhiệt độ, rồi bấm B thì hiện đúng độ sáng.'),
    greeting: 'Hãy biến micro:bit thành trợ lý biết trả lời: "Trời nóng bao nhiêu độ? Phòng sáng cỡ nào?"',
    guide: 'Dẫn học sinh gắn đúng cảm biến vào đúng nút: mỗi nút đọc một đại lượng rồi hiện ra.',
    mistakes: [
      { conditionCode: 'SWAPPED', hintVi: 'Số hiện ra không khớp với thanh nhiệt độ! Nút A của con đang đọc cảm biến nào?' },
      { conditionCode: 'NOT_SHOWN', hintVi: 'Cảm biến đã đo mà chưa nói ra. Con cho micro:bit hiện số đo lên màn hình bằng khối nào?' },
    ],
  }),
  course({
    n: 18, board: 'v2', titleVi: 'Bạn nhắc tập thể dục', subtitleVi: 'Cứ vài giây micro:bit lại bíp nhắc con vận động, bấm A để báo đã tập xong',
    minutes: 25, concepts: ['Hẹn giờ', 'Vòng lặp vô hạn', 'Thiết bị đeo thông minh'],
    hardware: [PARTS.buttons('A báo đã tập xong'), PARTS.buzzer('bíp nhắc nhở'), PARTS.led('hiện hình nhắc nhở')],
    blocks: ['snaplab_forever', 'snaplab_wait_seconds', 'snaplab_play_beep', 'snaplab_show_icon', 'snaplab_on_button_pressed'],
    win: atLeast('spaced_beeps', 2, 'Cứ mỗi vài giây micro:bit bíp nhắc một lần, ít nhất 2 lần cách nhau từ 2 giây trở lên.'),
    greeting: 'Ngồi lâu quá không tốt đâu! Hãy làm chiếc vòng nhắc con đứng dậy vận động nhé.',
    guide: 'Dẫn học sinh nhận ra phải đặt lệnh chờ trong vòng lặp để tiếng bíp cách đều nhau, không bíp liên hồi.',
    mistakes: [
      { conditionCode: 'BEEPS_TOO_CLOSE', hintVi: 'Còi kêu liên hồi, ai chịu nổi! Con muốn mỗi lần nhắc cách nhau bao lâu, và khối nào giữ khoảng đó?' },
      { conditionCode: 'ONE_BEEP', hintVi: 'Còi chỉ kêu một lần rồi thôi. Làm sao để việc nhắc nhở cứ lặp lại?' },
    ],
  }),
  course({
    n: 19, titleVi: 'Đèn nháy an toàn ban đêm', subtitleVi: 'Trời tối thì đèn nháy báo hiệu, trời sáng thì đèn ngủ yên',
    minutes: 25, concepts: ['An toàn giao thông', 'Điều kiện kết hợp vòng lặp', 'Cảm biến ánh sáng'],
    hardware: [PARTS.light('biết trời sáng hay tối'), PARTS.led('nháy đèn khi trời tối')],
    blocks: ['snaplab_forever', 'snaplab_read_light', 'controls_if', 'logic_compare', 'snaplab_show_icon', 'snaplab_wait_ms'],
    win: inOrder('night_flasher', ['NIGHT_FLASHING', 'DAY_QUIET'], 'Khi trời tối, đèn nháy sáng tắt ít nhất 4 lần; khi trời sáng lại, đèn không nháy nữa.'),
    greeting: 'Đi xe ban đêm cần đèn nháy để mọi người nhìn thấy con. Hãy làm chiếc đèn tự biết bật nhé!',
    guide: 'Dẫn học sinh đặt việc nháy đèn trong nhánh "trời tối" và nhớ cả nhánh trời sáng để đèn tắt.',
    mistakes: [
      { conditionCode: 'ALWAYS_FLASHING', hintVi: 'Giữa ban ngày đèn vẫn nháy! Điều kiện nào quyết định khi nào mới được nháy?' },
      { conditionCode: 'NO_BLINK', hintVi: 'Trời tối mà đèn chỉ sáng đứng yên. Muốn đèn nháy, con cần bật rồi làm gì tiếp?' },
    ],
  }),
  course({
    n: 20, titleVi: 'Sổ đếm loài vật', subtitleVi: 'Nút A ghi một con vật vừa thấy, nút B báo tổng số đã thấy',
    minutes: 20, concepts: ['Thu thập dữ liệu', 'Bộ đếm', 'Bảo vệ động vật'],
    hardware: [PARTS.buttons('A ghi một con, B hiện tổng'), PARTS.led('hiện tổng số con vật')],
    blocks: ['snaplab_on_button_pressed', 'snaplab_memory_add', 'snaplab_memory_get', 'snaplab_show_number', 'snaplab_forever'],
    win: atLeast('species_total_ok', 1, 'Bấm A ít nhất 3 lần để ghi lại, rồi bấm B: đèn phải hiện đúng tổng số lần đã bấm A.'),
    greeting: 'Nhà khoa học luôn ghi chép cẩn thận. Hãy làm một cuốn sổ điện tử đếm loài vật nhé!',
    guide: 'Dẫn học sinh phân vai hai nút: A chỉ ghi nhớ thêm một, B chỉ đọc số đã nhớ ra màn hình.',
    mistakes: [
      { conditionCode: 'TOTAL_WRONG', hintVi: 'Tổng micro:bit báo không bằng số lần con đã ghi! Nút A có cộng thêm vào số nhớ chưa?' },
      { conditionCode: 'B_DOES_NOTHING', hintVi: 'Bấm B mà màn hình không đổi. Nút B cần làm việc gì với số đã nhớ?' },
    ],
  }),
  course({
    n: 21, titleVi: 'Lưới đánh cá phát sáng', subtitleVi: 'Đèn nháy đều đặn để cá và rùa nhìn thấy lưới mà tránh ra',
    minutes: 20, concepts: ['Nhịp đều', 'Vòng lặp', 'Bảo vệ sinh vật biển'],
    hardware: [PARTS.led('nháy đều như đèn gắn lưới')],
    blocks: ['snaplab_forever', 'snaplab_show_icon', 'snaplab_wait_ms'],
    win: atLeast('net_blinks', 6, 'Cho đèn nháy đều ít nhất 6 lần: sáng rồi tắt, mỗi lần cách nhau từ 0,3 đến 1 giây.'),
    greeting: 'Cá và rùa biển thường mắc vào lưới. Một chiếc đèn nháy đều có thể cứu chúng đấy!',
    guide: 'Dẫn học sinh nhận ra phải có hai trạng thái sáng và tắt, mỗi trạng thái giữ đúng khoảng thời gian bằng nhau.',
    mistakes: [
      { conditionCode: 'UNEVEN', hintVi: 'Nhịp nháy lúc nhanh lúc chậm! Muốn đều thì thời gian chờ sau khi sáng và sau khi tắt nên thế nào?' },
      { conditionCode: 'NEVER_OFF', hintVi: 'Đèn sáng mãi chẳng nháy. Con cần hình nào để đèn tắt đi?' },
    ],
  }),

  // ---- Level 3: AI with micro:bit ----
  course({
    n: 22, titleVi: 'Dạy micro:bit nhận cử chỉ', subtitleVi: 'Thu thập mẫu chuyển động, gắn nhãn và huấn luyện một mô hình AI nhỏ',
    minutes: 30, concepts: ['Dữ liệu và nhãn', 'Huấn luyện mô hình', 'Kiểm thử độ chính xác'],
    hardware: [PARTS.accel('ghi lại chuyển động của con')], blocks: ['snaplab_show_icon'],
    win: atLeast('ml_model_ready', 1, 'Thu ít nhất 5 mẫu cho mỗi cử chỉ, bấm Huấn luyện, và đạt độ chính xác từ 80% trở lên khi kiểm thử.'),
    greeting: 'AI học từ ví dụ giống như con học vậy. Hãy cho nó xem thật nhiều ví dụ về từng cử chỉ nhé!',
    guide: 'Dẫn học sinh tự nhận ra: càng nhiều mẫu, càng đủ mỗi loại thì mô hình càng đoán đúng.',
    mistakes: [
      { conditionCode: 'TOO_FEW_SAMPLES', hintVi: 'Mô hình hay đoán sai quá! Con đã cho nó xem đủ nhiều ví dụ ở từng cử chỉ chưa?' },
      { conditionCode: 'UNBALANCED', hintVi: 'Có cử chỉ con cho xem ít hơn hẳn các cử chỉ khác. Điều đó ảnh hưởng gì đến mô hình nhỉ?' },
    ],
  }),
  course({
    n: 23, titleVi: 'Dùng mô hình AI trong chương trình', subtitleVi: 'Cho micro:bit hiện hình khác nhau theo cử chỉ mà mô hình AI nhận ra',
    minutes: 30, concepts: ['Mô hình AI trong code', 'Rẽ nhánh theo dự đoán', 'AI và đời sống'],
    hardware: [PARTS.accel('đưa chuyển động cho mô hình AI'), PARTS.led('hiện hình theo cử chỉ')],
    blocks: ['snaplab_forever', 'controls_if', 'snaplab_ml_label_is', 'snaplab_show_icon'],
    win: atLeast('ml_icons', 3, 'Cho mỗi cử chỉ (đứng yên, vẫy tay, lắc mạnh) hiện một hình riêng, cả ba hình phải khác nhau.'),
    greeting: 'Mô hình AI đã học xong rồi! Giờ con hãy cho micro:bit phản ứng theo điều nó nhận ra nhé.',
    guide: 'Dẫn học sinh dùng một khối "nếu" cho mỗi cử chỉ, mỗi nhánh hiện một hình khác nhau.',
    mistakes: [
      { conditionCode: 'ONE_BRANCH', hintVi: 'Mới có một cử chỉ có phản ứng! Con còn mấy cử chỉ nữa chưa được dạy?' },
      { conditionCode: 'SAME_ICON', hintVi: 'Hai cử chỉ đang hiện cùng một hình, làm sao con biết micro:bit nhận ra cái nào?' },
    ],
  }),
  course({
    n: 24, titleVi: 'Dữ liệu đa dạng cho AI công bằng', subtitleVi: 'Mô hình chỉ biết bạn A. Hãy thêm mẫu của bạn B để nó nhận ra cả hai',
    minutes: 30, concepts: ['Thiên lệch dữ liệu', 'Dữ liệu đa dạng', 'AI công bằng'],
    hardware: [PARTS.accel('ghi chuyển động của nhiều bạn')], blocks: ['snaplab_show_icon'],
    win: atLeast('ml_fair_accuracy', 80, 'Thêm mẫu của bạn B và huấn luyện lại, để mô hình đoán đúng từ 80% trở lên cho cả bạn A lẫn bạn B.'),
    greeting: 'Mô hình này hoạt động rất tốt với bạn A, nhưng bạn B lại hay bị nhận sai. Vì sao vậy nhỉ?',
    guide: 'Dẫn học sinh tự phát hiện mô hình chưa từng thấy dữ liệu của bạn B, và cần thêm mẫu đa dạng.',
    mistakes: [
      { conditionCode: 'ONLY_A_DATA', hintVi: 'Mô hình vẫn sai với bạn B! Nó đã từng được xem cử chỉ của bạn B chưa?' },
      { conditionCode: 'FORGOT_RETRAIN', hintVi: 'Con đã thêm mẫu nhưng độ chính xác không đổi. Mô hình cần làm gì để học thêm mẫu mới?' },
    ],
  }),

  // ---- Level 4: computational thinking, Python, security ----
  course({
    n: 25, titleVi: 'Từ lưu đồ đến chương trình', subtitleVi: 'Đọc lưu đồ rồi viết đúng chương trình: tim đập 3 lần, rồi hiện dấu ✓',
    minutes: 25, concepts: ['Lưu đồ', 'Vòng lặp có đếm', 'Phân rã bài toán'],
    hardware: [PARTS.led('thực hiện đúng lưu đồ')],
    blocks: ['controls_repeat_ext', 'snaplab_show_icon', 'snaplab_wait_ms'],
    win: atLeast('flowchart_ok', 1, 'Làm đúng lưu đồ: hiện tim và tắt, lặp đúng 3 lần, rồi hiện dấu ✓.'),
    greeting: 'Lưu đồ là bản đồ của chương trình. Con hãy đi theo từng mũi tên để viết code nhé!',
    guide: 'Dẫn học sinh đọc lưu đồ theo thứ tự: phần lặp có số lần cụ thể, rồi mới đến bước kết thúc.',
    mistakes: [
      { conditionCode: 'WRONG_REPEAT_COUNT', hintVi: 'Tim đập chưa đúng số lần trong lưu đồ! Hộp "lặp" ghi mấy lần?' },
      { conditionCode: 'CHECK_TOO_EARLY', hintVi: 'Dấu ✓ chỉ được hiện sau khi lặp xong. Trong lưu đồ nó nằm trước hay sau vòng lặp?' },
    ],
  }),
  course({
    n: 26, titleVi: 'Bảng tên bằng Python', subtitleVi: 'Làm bảng tên bằng khối, rồi đọc đoạn Python tương ứng và tìm dòng lệnh hiện chữ',
    minutes: 25, concepts: ['Lập trình khối và văn bản', 'Python cơ bản', 'Đọc hiểu code'],
    hardware: [PARTS.led('hiện tên của con')], blocks: ['snaplab_show_text'],
    win: atLeast('python_badge_ok', 1, 'Cho micro:bit hiện tên con (ít nhất 3 chữ), rồi mở "Xem code MicroPython" và chọn đúng dòng lệnh làm việc đó.'),
    greeting: 'Cùng một chương trình có thể viết bằng khối hoặc bằng chữ. Hãy xem code Python của con trông thế nào!',
    guide: 'Dẫn học sinh mở phần xem code, đối chiếu từng khối với từng dòng Python và tự tìm dòng lệnh hiện chữ.',
    mistakes: [
      { conditionCode: 'WRONG_LINE', hintVi: 'Dòng đó không làm cho chữ hiện lên! Con thử tìm trong code Python dòng nào ứng với khối "Hiện chữ"?' },
      { conditionCode: 'NO_TEXT', hintVi: 'Màn hình chưa hiện tên của con. Con đã ghép khối hiện chữ và chạy thử chưa?' },
    ],
  }),
  course({
    n: 27, titleVi: 'Mẫu ánh sáng thư giãn', subtitleVi: 'Ghép các hình theo một mẫu lặp đi lặp lại để làm góc thư giãn trong lớp',
    minutes: 25, concepts: ['Mã giả', 'Mẫu lặp', 'Thiết kế cho người dùng'],
    hardware: [PARTS.led('chiếu các mẫu ánh sáng')],
    blocks: ['snaplab_forever', 'snaplab_show_icon', 'snaplab_wait_ms'],
    win: atLeast('relax_pattern', 1, 'Chiếu ít nhất 3 hình khác nhau thành một mẫu và lặp lại mẫu đó ít nhất 2 vòng, mỗi hình giữ chừng nửa giây trở lên.'),
    greeting: 'Có bạn cần những ánh sáng nhẹ nhàng để bình tĩnh lại. Con hãy thiết kế một mẫu thật êm nhé!',
    guide: 'Dẫn học sinh viết mã giả cho mẫu trước, rồi nhận ra cần vòng lặp và thời gian chờ đủ chậm để dễ chịu.',
    mistakes: [
      { conditionCode: 'TOO_FEW_PICTURES', hintVi: 'Mẫu của con mới có một hai hình thôi. Con thêm hình nào nữa cho mẫu đẹp hơn?' },
      { conditionCode: 'TOO_FLASHY', hintVi: 'Hình đổi nhanh quá, mắt dễ mỏi! Với góc thư giãn, mỗi hình nên giữ bao lâu?' },
    ],
  }),
  course({
    n: 30, board: 'v2', titleVi: 'Máy nhắc uống nước', subtitleVi: 'Đến giờ thì bíp nhắc, uống xong bấm A để xác nhận',
    minutes: 30, concepts: ['Công nghệ sức khỏe', 'Hẹn giờ và xác nhận', 'Thiết kế sản phẩm'],
    hardware: [PARTS.buttons('A xác nhận đã uống'), PARTS.buzzer('bíp nhắc'), PARTS.led('hiện hình nhắc và xác nhận')],
    blocks: ['snaplab_forever', 'snaplab_wait_seconds', 'snaplab_play_beep', 'snaplab_show_icon', 'snaplab_on_button_pressed'],
    win: inOrder('water_reminder', ['WATER_REMINDER', 'WATER_CONFIRMED'], 'Đến giờ thì còi bíp và hiện ☹; khi con bấm A thì hiện ✓ để xác nhận đã uống nước.'),
    greeting: 'Quên uống nước thì mệt lắm. Hãy làm một chiếc máy nhắc con uống đủ nước mỗi ngày nhé!',
    guide: 'Dẫn học sinh tách hai việc: một vòng lặp tự nhắc theo giờ, và một nút để người dùng xác nhận.',
    mistakes: [
      { conditionCode: 'NO_CONFIRM', hintVi: 'Bấm A mà máy chẳng đổi gì! Việc xác nhận cần một khối chờ sự kiện nào?' },
      { conditionCode: 'REMIND_TOO_OFTEN', hintVi: 'Máy nhắc liên tục làm bạn khó chịu. Khoảng cách giữa hai lần nhắc nên là bao lâu?' },
    ],
  }),

  // ---- Level 5: advanced ----
  course({
    n: 31, titleVi: 'Mô hình AI đúng đến đâu?', subtitleVi: 'Thử mô hình nhiều lần, tìm ra cử chỉ mà nó nhận sai nhiều nhất',
    minutes: 30, concepts: ['Độ chính xác', 'Ma trận nhầm lẫn', 'Đánh giá hệ thống AI'],
    hardware: [PARTS.accel('ghi chuyển động để thử mô hình')], blocks: ['snaplab_show_icon'],
    win: atLeast('weakest_ok', 1, 'Thử mô hình ít nhất 20 lần, rồi chọn đúng cử chỉ mà nó nhận sai nhiều nhất.'),
    greeting: 'Một hệ thống AI tốt phải biết mình sai ở đâu. Hãy thử thật nhiều lần và đếm xem nhé!',
    guide: 'Dẫn học sinh so sánh số lần đoán đúng của từng cử chỉ và hỏi vì sao cử chỉ yếu nhất lại hay bị nhầm.',
    mistakes: [
      { conditionCode: 'TOO_FEW_TESTS', hintVi: 'Mới thử có vài lần thì chưa kết luận được! Cần thử thêm bao nhiêu lần cho mỗi cử chỉ?' },
      { conditionCode: 'LOOKED_AT_TOTAL', hintVi: 'Độ chính xác chung khá cao, nhưng có cử chỉ nào bị nhận sai nhiều hơn các cử chỉ khác không?' },
    ],
  }),
  course({
    n: 32, titleVi: 'Đồng hồ đo thời gian đèn bật', subtitleVi: 'Dùng cảm biến ánh sáng đếm số giây đèn trong phòng được bật để tính điện năng',
    minutes: 35, concepts: ['Thu thập dữ liệu thật', 'Đếm thời gian', 'Điện năng tiêu thụ'],
    hardware: [PARTS.light('biết đèn đang bật hay tắt'), PARTS.led('hiện số giây đèn bật')],
    blocks: ['snaplab_forever', 'snaplab_read_light', 'controls_if', 'logic_compare', 'snaplab_memory_add', 'snaplab_memory_get', 'snaplab_show_number', 'snaplab_wait_seconds'],
    win: atLeast('energy_ok', 1, 'Để đèn sáng ít nhất 5 giây: số giây micro:bit hiện ra phải khớp với số giây đèn sáng thật (sai lệch không quá 1,5 giây).'),
    greeting: 'Muốn tiết kiệm điện, trước hết phải biết đèn bật bao lâu. Hãy để micro:bit làm đồng hồ bấm giờ nhé!',
    guide: 'Dẫn học sinh nhận ra cứ mỗi giây chờ mà đèn đang sáng thì cộng thêm 1 vào số nhớ, và chờ đúng 1 giây mỗi vòng.',
    mistakes: [
      { conditionCode: 'COUNTS_DARK_TOO', hintVi: 'Đèn tắt mà số giây vẫn tăng! Con chỉ nên cộng thêm khi điều kiện nào đúng?' },
      { conditionCode: 'WAIT_NOT_ONE_SECOND', hintVi: 'Số giây chạy nhanh hơn đồng hồ thật. Mỗi vòng lặp con chờ bao lâu, và mỗi lần cộng thêm bao nhiêu?' },
    ],
  }),
  course({
    n: 33, board: 'v2', titleVi: 'Báo động nước nóng lên', subtitleVi: 'Theo dõi nhiệt độ nước biển: quá 30°C thì báo động để bảo vệ san hô',
    minutes: 30, concepts: ['Giám sát môi trường', 'Ngưỡng cảnh báo', 'Biến đổi khí hậu'],
    hardware: [PARTS.temp('giả làm cảm biến nước biển'), PARTS.buzzer('bíp báo động'), PARTS.led('hiện ☺ khi mát, ✕ khi nóng')],
    blocks: ['snaplab_forever', 'snaplab_read_temp', 'controls_if', 'logic_compare', 'snaplab_show_icon', 'snaplab_play_beep', 'snaplab_wait_ms'],
    win: inOrder('ocean_monitor', ['OCEAN_COOL_OK', 'OCEAN_WARM_ALERT', 'OCEAN_RECOVER'], 'Nước mát (28°C trở xuống) hiện ☺; trên 30°C hiện ✕ kèm tiếng bíp; mát lại thì hiện ☺ trở lại.'),
    greeting: 'San hô rất nhạy với nhiệt độ nước. Hãy làm một phao canh gác để cảnh báo sớm nhé!',
    guide: 'Dẫn học sinh chọn ngưỡng dựa trên số liệu và nhớ nhánh "ngược lại" để trạng thái trở về bình thường.',
    mistakes: [
      { conditionCode: 'NO_RECOVERY', hintVi: 'Nước mát rồi mà máy vẫn báo động! Khi điều kiện nóng không còn đúng, máy cần làm gì?' },
      { conditionCode: 'NO_SOUND', hintVi: 'Màn hình đã báo nhưng chưa ai nghe thấy. Muốn gọi người đến, con cần thêm gì?' },
    ],
  }),
  course({
    n: 34, board: 'v2', titleVi: 'Bảo vệ cây khỏi bị chặt trộm', subtitleVi: 'Gió thổi nhẹ thì bỏ qua, nhưng nhiều cú rung liên tiếp thì báo động',
    minutes: 35, concepts: ['Phân biệt tín hiệu và nhiễu', 'Đếm sự kiện', 'Giám sát từ xa'],
    hardware: [PARTS.accel('cảm nhận cây bị rung lắc'), PARTS.buzzer('bíp báo động'), PARTS.led('hiện ✕ khi có kẻ chặt cây')],
    blocks: ['snaplab_on_shake', 'snaplab_memory_add', 'snaplab_memory_get', 'controls_if', 'logic_compare', 'snaplab_show_icon', 'snaplab_play_beep', 'snaplab_forever'],
    win: inOrder('tree_protector', ['WIND_IGNORED', 'CHOP_ALARM'], 'Lắc 1 lần (gió nhẹ) thì không báo động; lắc liên tiếp từ 3 lần trở lên (có người chặt) thì hiện ✕ và bíp.'),
    greeting: 'Cây xanh bị chặt trộm mà không ai hay. Hãy làm thiết bị biết phân biệt gió và người chặt cây nhé!',
    guide: 'Dẫn học sinh dùng số nhớ đếm số cú rung, chỉ báo động khi đếm đủ ngưỡng chứ không báo ngay cú đầu tiên.',
    mistakes: [
      { conditionCode: 'ALARM_ON_FIRST_SHAKE', hintVi: 'Gió thổi nhẹ một cái mà còi đã kêu! Con cần đếm đến mấy thì mới tin là có người chặt cây?' },
      { conditionCode: 'NEVER_ALARMS', hintVi: 'Chặt liên tục mà máy vẫn im. Số đếm của con có được cộng thêm sau mỗi cú rung không?' },
    ],
  }),
];
