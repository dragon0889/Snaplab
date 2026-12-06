# Đề xuất thiết kế: thêm bộ kit Yahboom Super Kit vào SnapLab

**Trạng thái: đề xuất, chưa có dòng mã nào.** Đọc cùng `docs/kits/yahboom-superkit.md` (sơ đồ cổng, mức chắc chắn từng thông tin).

## 0. Điều cần biết trước

- Mạch Super:bit không chỉ có PCA9685: tài liệu cho thấy thêm **2 chip cầu H DRV8833** cho 4 động cơ. Thư viện MicroPython
  (mục 4) vì vậy phải điều khiển cả hai tầng: PCA9685 cho PWM, DRV8833 qua hai đầu vào mỗi động cơ.
- Mã SnapLab hiện tại giả định bo "SnapLab PH2.0 Shield" (`PH2.0-1..4`, `SERVO-1/2`, `MOTOR-A/B`). Trên micro:bit, khối động cơ DC
  đang ném `NotImplementedError` (`src/lib/blockly/helpers.ts`). Bộ kit mới vừa là kit khác, vừa là cách để micro:bit có động cơ.
- Kiểu `LessonConfig` hiện có `hardwarePorts: PortMapping[]` với `port` là một liên hợp cố định, `pinInfo` bắt buộc có cả `esp32` lẫn `microbit`.

## 1. Trường `kit` trong `LessonConfig`

```ts
// src/lib/kits/types.ts (mới)
export type KitId = "snaplab-shield" | "yahboom-superkit";

// curriculum.ts
interface LessonConfig {
  // ...
  /** Which hardware kit the lesson is built for. Missing = "snaplab-shield" (today's lessons). */
  kit?: KitId;
  hardwarePorts: PortMapping[];
}
```

Việc cần đổi để bài cũ không hỏng:

1. `PortMapping.port` đổi từ `HardwarePortType` thành `string`, và có kiểm tra theo kit: danh sách cổng hợp lệ nằm ở
   `KIT_DEFINITIONS[kit].ports`. Bài cũ không đổi vì kit mặc định vẫn dùng đúng danh sách cũ.
2. `PortMapping.pinInfo` đổi thành `Partial<Record<Board, string>>`; kit Super:bit chỉ có `microbit`.
3. `HardwareComponentType` thêm các linh kiện của Super:bit: `superbit_motor`, `superbit_servo180`, `superbit_servo270`, `superbit_rgb_strip`,
   `superbit_buzzer`, `superbit_ultrasonic`. Các linh kiện điện tử đã có trong `kit-parts.json` (`anchor`: motorA, board, sonar...)
   ánh xạ sang đây.
4. `SimulationType` không đổi. Bài xe dùng `rover-arena` (kit chỉ thay "phần cứng thật" phía sau).
5. Một test mới (`kits.test.ts`): mọi bài có `kit` thì mọi `port` phải nằm trong danh sách cổng của kit, và không hai linh kiện trùng chân.

Giao diện: thẻ bài hiện nhãn kit nhỏ; trang "kết nối" hiện sơ đồ cổng theo kit (`PortDiagram.tsx` đọc từ `KIT_DEFINITIONS`).

## 2. Cấu hình bo mạch `superbit.ts`

Một file dữ liệu thuần (không phụ thuộc React, test được bằng Vitest), đặt ở `src/lib/kits/superbit.ts`:

```ts
export const SUPERBIT = {
  id: "yahboom-superkit",
  board: "microbit",
  pca9685: { i2cAddress: 0x40 /* TO VERIFY by I2C scan */, pwmHz: 50 /* TO VERIFY */ },
  i2c: { sda: "P20", scl: "P19" },
  motors: { M1: { in1: 11, in2: 10 }, M2: { in1: 8, in2: 9 }, M3: { in1: 15, in2: 14 }, M4: { in1: 12, in2: 13 } },  // PCA9685 channels, TO VERIFY
  servos: { S1: 0, S2: 1, S3: 2, S4: 3, S5: 4, S6: 5, S7: 6, S8: 7 },
  rgb: { pin: "P12", count: 4 },
  serial: { rx: "P16", tx: "P15" },
  buzzer: { pin: "P0" /* TO VERIFY */ },
  servoPulseUs: { servo180: [500, 2500], servo270: [500, 2500] /* starting values, MEASURE */ },
} as const;
```

Kèm các hàm thuần để test, không có tác dụng phụ:

- `motorDuty(speedPercent) → { in1Duty, in2Duty }` (−100..100 sang hai kênh PWM 12 bit; một kênh mang PWM, kênh kia 0).
- `servoDuty(kind, angle) → duty` (góc sang độ rộng xung, kẹp theo dải 0..180 hoặc 0..270).
- `prescaleFor(hz)`: công thức trong tờ dữ liệu PCA9685 (tần số dao động 25 MHz).

Mỗi hằng đánh dấu `TO VERIFY` là một mục trong danh sách "việc còn thiếu" của `yahboom-superkit.md`. Có một test chặn: build
thất bại nếu còn `TO VERIFY` mà bài thử đã bật `hardwareVerified: true` (cờ này người dùng chỉ bật sau khi thử mạch thật).

Ánh xạ cổng chung ↔ cổng riêng của kit (để cùng một chương trình Blockly chạy trên mô phỏng xe và xe thật):

| Khối chung (đã có) | Super:bit |
|---|---|
| `MOTOR-A` (bánh trái) | M1 |
| `MOTOR-B` (bánh phải) | M2 |
| `SERVO-1` | S1 |
| `SERVO-2` | S2 |

Quy ước trái/phải của M1, M2 phải được xác nhận trên mô hình `pretty-car` thật.

## 3. Bộ khối Blockly cho Super:bit

Tái dùng tối đa khối `snaplab_*` hiện có, thêm khối riêng chỉ cho thứ SnapLab chưa có.

| Khối | Trạng thái | Ghi chú |
|---|---|---|
| `snaplab_set_dc_motor_speed` | dùng lại | PORT = MOTOR-A/B được ánh xạ sang M1/M2. Trên micro:bit sinh gọi `superbit_motor(...)` thay vì `NotImplementedError` |
| `snaplab_drive_motors` | dùng lại | Hướng tiến, lùi, trái, phải, dừng; tốc độ cố định như hiện nay |
| `snaplab_set_servo_angle` | dùng lại | Thêm biến thể 270° qua một dropdown loại servo |
| `snaplab_play_beep`, `snaplab_play_tone_hz` | dùng lại | Còi trên mạch |
| `snaplab_read_ultrasonic_cm` | dùng lại | Cần mô-đun siêu âm và chân của nó (còn thiếu, mục 5 ở tài liệu kit) |
| `snaplab_set_rgb` | mở rộng | Trên Super:bit có 4 đèn: thêm tham số chỉ số đèn (1..4 hoặc "tất cả") |
| `superbit_motor_pair` | mới | Tương đương hàm điều khiển hai động cơ của Yahboom: hai công suất độc lập, để rẽ mềm |
| `superbit_servo_wait` | mới | Đặt góc rồi chờ servo tới nơi (tránh chồng lệnh) |

Không thêm khối động cơ bước và tay cầm ở đợt đầu. Mọi khối mới đi theo SKILL `rover-lesson` bước 4: cần đủ `blocks.ts`,
`interpreter.ts`, `python.ts` và `constants.ts`, và có test sinh mã (`python.ts` đã được kiểm bằng Blockly headless trong test bài 20).

Chọn khối: `defaultBlocklyBlocks` của bài vẫn là danh sách chuỗi; kit không đổi cơ chế này.

## 4. Thư viện MicroPython `snaplab_superbit.py` (tự viết)

Viết từ tờ dữ liệu của chip, **không sao chép mã của Yahboom** (giấy phép chưa rõ). Chỉ dùng API của MicroPython micro:bit (`microbit.i2c`).

Khung chức năng:

| Hàm | Việc làm |
|---|---|
| `init()` | Đặt chế độ PCA9685 (thoát ngủ), đặt tần số PWM qua thanh ghi prescale (công thức trong tờ dữ liệu), bật tự tăng địa chỉ |
| `set_pwm(channel, duty)` | Ghi 4 byte thanh ghi `LEDn_ON/OFF` của kênh `n` (địa chỉ cơ sở + 4 × kênh) |
| `motor(port, speed)` | Công suất −100..100 sang hai kênh của cổng. Đảo chiều bằng cách đổi kênh nào mang PWM |
| `motor_pair(left, right)` | Gọi `motor` hai lần |
| `stop_all()` | Đưa mọi kênh động cơ về 0 (gọi trong khối "dừng" và khi lỗi) |
| `servo(port, angle, kind)` | Góc sang độ rộng xung theo `kind` (180 hoặc 270) |
| `rgb(index, color)` | Ghi 1 trong 4 đèn qua chân dữ liệu (cách giao tiếp tùy kiểu đèn; xem việc còn thiếu) |
| `beep(freq, ms)` | Phát nhạc trên chân còi |

Cách đưa lên mạch:

- Giữ cách hiện nay: `generateMicroPython` chèn đoạn trợ giúp **ngay trong chương trình sinh ra** (như các hàm trong `helpers.ts`),
  không cần file riêng trên micro:bit. File `snaplab_superbit.py` nằm trong repo như nguồn duy nhất của các hàm đó
  (`public/micropython/snaplab_superbit.py`); một script (`scripts/kits/inline-superbit.mjs`) nhúng nội dung vào `helpers.ts`
  khi build để hai bản không lệch nhau, kèm test so sánh.
- Kiểm bộ nhớ: micro:bit V1 rất ít RAM. Thư viện phải gọn (không lớp lồng, không chuỗi dài). Phải đo bản V1 và V2.
- Cổng nối tiếp và giao thức khung dữ liệu giữ như hiện nay (`115200` baud trên V2, `9600` trên V1).

Kiểm thử:

1. Pure-TS test cho `motorDuty`, `servoDuty`, `prescaleFor` (dữ liệu từ tờ dữ liệu).
2. Test chạy chương trình sinh ra với một "I2C giả" ghi lại các lần ghi thanh ghi: chương trình mẫu của bài xe phải ghi đúng kênh/độ rộng xung.
3. Một lần thử thật với `pretty-car` đã lắp, ghi lại kết quả vào `yahboom-superkit.md` để chuyển `TO VERIFY` thành "đã đo".

## 5. Cách `lesson-factory` tạo bài từ `work/<model>/steps.draft.json`

Hiện `lesson-factory` đi: brainstorm, review, code. Thêm một **nhánh khởi đầu từ sách** (không thay nhánh cũ):

```
work/<model>/steps.draft.json  +  kit-parts.json  +  docs/kits/<kit>.md
        │
        ▼  (1) scripts/kits/draft-lesson.mjs   — không AI, chạy được trong CI
   work/<model>/lesson.draft.json   (LessonConfig dạng nháp + báo cáo thiếu sót)
        │
        ▼  (2) lesson-brainstormer              — viết phần sư phạm: tựa, câu hỏi gợi mở, điều kiện thắng
        ▼  (3) lesson-reviewer                  — cổng phản biện như hiện nay (tối đa 2 lần sửa)
        ▼  (4) lesson-coder                     — ghi curriculum.ts, kiểm tra typecheck/lint/test
```

Bước (1) tự điền được những gì đã có dữ liệu:

| Trường | Lấy từ |
|---|---|
| `kit` | tham số dòng lệnh |
| `legoStepCount` | số bước trong `steps.draft.json` |
| `requiresLegoAssembly` | `true` |
| `hardwarePorts` | các chi tiết `kind: "electronic"`/`"other"` trong danh mục, theo `anchor` (động cơ, bo mạch, cảm biến) |
| `assembly` | để trống đến khi có mô hình LDraw (theo `docs/ldraw-pipeline.md`); bước Lắp 3D hiện "Sắp có" |
| nội dung từng bước lắp | `textVi` của từng bước (dùng cho bước Lắp 3D và gia sư) |

Không tự điền (cần người hoặc agent sư phạm): tựa bài, điều kiện thắng, gợi ý Socratic, khối Blockly.

Cổng chặn trước khi tạo bài từ một mô hình:

- Mọi dòng chi tiết điện tử của mô hình phải có `status: "confirmed"` hoặc có người duyệt ghi nhận; chi tiết còn `candidate` ở
  dòng độ chắc thấp thì script dừng và in danh sách.
- Mô hình có đủ phần cứng: ví dụ `pretty-car` hiện chỉ ghi **1 bánh xe** trong bản nháp (xe thật có 2), cần sửa trước khi bài chạy.
- Tên mô hình trên sách ↔ id bài (`lesson-21`...) lưu ở một bảng nhỏ `assets-src/manuals/lesson-map.json`.

## 6. Ba bài thử

Cả ba đều dùng kit `yahboom-superkit`, bo `microbit`. Bước **Lắp 3D** hiện "Sắp có" (chưa có mô hình LDraw);
số bước lắp lấy từ sách: 10, 23 và 7.

### 6.1 Pretty car: xe hai bánh chạy theo đường dẫn

- **Mô hình:** `pretty-car`, 10 bước lắp. Linh kiện điện tử: 2 động cơ đỏ, bo micro:bit, bánh bi, bánh xe.
  (Bản nháp ghi 1 bánh xe: xác nhận lại với sách trước khi dùng.)
- **Cổng:** M1 (bánh trái), M2 (bánh phải). Dùng khối `snaplab_set_dc_motor_speed` và `snaplab_drive_motors`.
- **Mô phỏng:** `rover-arena`, sa bàn mới "đường vuông" hoặc dùng lại `slalom`; chọn khi viết bài.
- **Điều kiện hoàn thành (`sequence_complete`):** chương trình điều khiển xe chạy một hình vuông: chuỗi nhãn lái
  `FORWARD → LEFT → FORWARD → LEFT → FORWARD → LEFT → FORWARD → STOP`, mỗi cạnh chạy ít nhất 1 giây, và xe dừng hẳn ở cuối.
  - Đo được ở cả mô phỏng và xe thật: nhãn `drive` trong khung dữ liệu.
  - Chỉ đo ở mô phỏng: xe quay lại cách điểm xuất phát không quá 25 cm, không va chạm.
- **Điều kiện cần bật `hardwareVerified`:** đã thử M1/M2 trên xe thật; chiều "tiến" đúng; không đổi dấu khi đổi board V1/V2.

### 6.2 Auto-door: cửa mở khi bấm nút

- **Mô hình:** `auto-door`, 23 bước lắp. Linh kiện điện tử: 1 servo (xám), bo micro:bit.
- **Cổng:** S1 (servo). Nút A của micro:bit là đầu vào (cổng "ONBOARD").
- **Mô phỏng:** `matter-2d` hoặc `ui-motion` đơn giản: cánh cửa quay theo góc servo.
- **Điều kiện hoàn thành (`servo_angle`):** khi bấm nút A, servo quay tới góc mở (90° ± 5°) và giữ yên ít nhất 1 giây, rồi
  tự về góc đóng (0° ± 5°) trong vòng 5 giây. Đo được ở cả mô phỏng và xe thật (`servo_deg` trong khung dữ liệu).
- **Chưa có trong mô hình:** cảm biến để cửa tự mở khi có người đến (sách có mô hình "Automatic safety door" cho khóa cảm biến, nhưng
  mô hình `auto-door` này chỉ có servo). Bài thử chỉ dùng nút; thêm cảm biến siêu âm là bài mở rộng sau.
- **Loại servo:** servo trong kit có thể là 270° hay 180°: cần biết để chọn đúng hàm và dải góc (mục 5 của tài liệu kit).

### 6.3 Ultrasonic rangefinder: thước đo khoảng cách cầm tay

- **Mô hình:** `ultrasonic-handheld-rangefinder`, 7 bước lắp. Linh kiện điện tử: bo micro:bit, mô-đun siêu âm.
- **Cổng:** cổng cảm biến siêu âm (chân còn phải xác nhận), ma trận LED 5×5 của micro:bit để hiển thị.
- **Mô phỏng:** `svg-sonar` (đã có) với vật cản kéo được.
- **Điều kiện hoàn thành (`hardware_telemetry` kèm `sensor_threshold`):**
  1. Chương trình gửi `ultrasonic_cm` đều, ít nhất 5 lần mỗi giây trong 5 giây liên tiếp, mọi giá trị nằm trong 2..200 cm.
  2. Trong lúc đó, khoảng cách thay đổi ít nhất 10 cm (học sinh phải đưa vật lại gần và ra xa), chứng tỏ chương trình đo thật chứ không in số cố định.
  3. Ma trận LED hiển thị số hoặc mức (kiểm tra ở mô phỏng; trên xe thật không đo được vì không có tín hiệu màn hình).
- **Điều kiện hoàn thành chặt hơn (tùy chọn):** đặt vật cách 20 cm và 50 cm, số đo lệch tối đa 2 cm so với thước thật. Chỉ dùng ở lớp có thước.

## 7. Thứ tự làm đề xuất (sau khi bạn duyệt)

1. Đo thật trên một mạch Super:bit: quét I2C, thử M1..M4 và S1..S8, tìm chân còi/RGB (cập nhật `yahboom-superkit.md`).
2. `src/lib/kits/` (kiểu, `superbit.ts`, hàm thuần) và test.
3. `snaplab_superbit.py`, nhúng vào bộ sinh mã, test với I2C giả.
4. Khối Blockly và ánh xạ MOTOR-A/B → M1/M2.
5. Bài `pretty-car` (cần bước 1-4), rồi `ultrasonic-rangefinder`, rồi `auto-door`.
6. Nhánh `lesson-factory` từ sách (script `draft-lesson.mjs`).

## 8. Câu hỏi cần bạn quyết định

1. Bạn có mạch Super:bit thật để đo bước 1 không? Nếu chưa, các hằng số `TO VERIFY` chỉ là giả định.
2. Kit mới có đi cùng cấp độ riêng ("Cấp độ 5") hay xếp vào cấp hiện có? Ảnh hưởng đến `level` và thẻ bài.
3. Bài `pretty-car` dùng sa bàn có sẵn hay thêm sa bàn mới "đường vuông"?
4. Có làm tay cầm `ghandle` và động cơ bước trong đợt này không? Đề xuất: không.
5. micro:bit V1 không có loa: bài có còi sẽ chỉ nghe được trên web hoặc phải thay bằng hiển thị LED. Chọn cách nào?
