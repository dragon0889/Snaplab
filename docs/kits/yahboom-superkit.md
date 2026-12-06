# Bộ kit Yahboom Building:bit Super Kit — sơ đồ cổng và chức năng

Tài liệu tham chiếu nội bộ cho SnapLab, viết lại bằng lời của chúng tôi từ tài liệu công khai của Yahboom.
Mức chắc chắn của từng thông tin được ghi ở cột **Độ chắc**:

- **Rõ**: trang web hoặc tài liệu nói thẳng.
- **Suy ra**: đọc được từ bảng nhưng văn bản bị xáo trộn, hoặc suy từ cách mạch được thiết kế. Cần đối chiếu mắt với bản gốc trước khi viết mã.
- **Chưa có**: nguồn công khai chưa ghi. Phải đo hoặc hỏi nhà sản xuất.

## 1. Bộ kit là gì

Một bộ khối lắp ghép tương thích Technic, điều khiển bằng **BBC micro:bit** đặt trên **mạch mở rộng Super:bit**.
Sách hướng dẫn có **32 mô hình** (xe, nhện, robot hai chân, cửa tự động, quạt...). Mỗi mô hình có bài học MakeCode và
bài học MicroPython, kèm một nhóm bài về cảm biến (siêu âm, biến trở, ánh sáng, hồng ngoại, nhiệt độ - độ ẩm, nhận màu, cần xoay).

## 2. Mạch Super:bit

### 2.1 Tính năng nêu trên trang giới thiệu

| Hạng mục | Mô tả | Độ chắc |
|---|---|---|
| Khe micro:bit | Cắm micro:bit; mạch đối xứng hai bên, lỗ khớp với khối Technic | Rõ |
| Nguồn | Khe pin 18650, cổng USB cấp điện, cổng nguồn ngoài 3–5 V. Chưa có số dung lượng/sạc | Rõ |
| Động cơ DC | 4 cổng | Rõ |
| Servo | 8 cổng (loại 180° và 270° đều có trong thư viện) | Rõ |
| Động cơ bước | 2 cổng (B1, B2) theo thư viện Python | Rõ (thư viện) |
| Đèn RGB | 4 đèn lập trình được | Rõ |
| Còi | 1 còi trên mạch | Rõ |
| Cổng I2C | 1 cổng | Rõ |
| Cổng cảm biến | "Nhiều cổng" nhận mô-đun cảm biến Yahboom. Chưa có số lượng và chân của từng cổng | Chưa có |
| Cổng camera WiFi | Cổng nối tiếp | Rõ |
| Chân micro:bit | Mạch kéo 17 chân IO của micro:bit ra ngoài | Rõ |

### 2.2 Chip điều khiển và bus

| Hạng mục | Nội dung | Độ chắc |
|---|---|---|
| Bộ tạo PWM | **PCA9685** (16 kênh PWM, nối I2C). Hướng dẫn phần cứng gọi nó là "PCA9685 PWM" | Suy ra (từ bảng) |
| Mạch cầu H | **2 chip DRV8833**, mỗi chip có hai cầu H (A và B), mỗi cầu H điều khiển một động cơ, nên 2 chip lo 4 động cơ | Suy ra |
| I2C | SDA = **P20**, SCL = **P19** (chân micro:bit) | Suy ra |
| Địa chỉ I2C của PCA9685 | Tài liệu công khai không ghi. Địa chỉ mặc định theo thiết kế của chip là 0x40, nhưng phải đo bằng quét I2C | Chưa có |
| Tần số PWM cho servo | Không ghi. 50 Hz là giá trị thông dụng của servo | Chưa có |

### 2.3 Bảng cổng và kênh

Nguồn của bảng này là bản PDF "Superbit hardware interface manual". Văn bản trong PDF bị mã hóa phông chữ nên chúng tôi
giải mã bằng một đoạn script riêng; thứ tự các ô bị xáo trộn. Vì vậy **mọi dòng dưới đây là "Suy ra"** và cần mở PDF gốc để đối chiếu.

**Servo (8 cổng):** S1 đến S8 nối vào kênh PWM 0 đến 7 của PCA9685, mỗi cổng một kênh (S1 = kênh 0, S2 = kênh 1, ... S8 = kênh 7).

**Động cơ DC (4 cổng):** Bốn động cơ dùng 8 kênh PWM còn lại (kênh 8 đến 15), mỗi động cơ hai kênh vào hai đầu vào của cầu H.

| Cổng | Chip cầu H | Hai kênh PCA9685 (đầu vào của cầu H) |
|---|---|---|
| M1 | DRV8833 thứ nhất, cầu A | 11 và 10 |
| M2 | DRV8833 thứ nhất, cầu B | 8 và 9 |
| M3 | DRV8833 thứ hai, cầu B | 15 và 14 |
| M4 | DRV8833 thứ hai, cầu A | 12 và 13 |

Cách mã hóa chiều quay (kênh nào mang PWM thì chạy tiến hay lùi) không có trong tài liệu. Với cầu H kiểu DRV8833
thông thường: PWM trên một đầu vào và 0 trên đầu vào kia, đổi chân để đảo chiều. Phải thử trên xe thật để biết dấu "tiến".

**Chân micro:bit mà mạch dùng trực tiếp:**

| Chức năng | Chân | Độ chắc |
|---|---|---|
| I2C (SDA, SCL) | P20, P19 | Suy ra |
| Đèn RGB (chân dữ liệu DIN) | P12 | Suy ra |
| Cổng nối tiếp camera WiFi (RX, TX) | P16, P15 | Suy ra |
| Còi | Nối trực tiếp vào một chân micro:bit; bản giải mã cho thấy chữ "P0" nhưng đoạn này rất lộn xộn | Suy ra, cần xem lại |

Lưu ý: bảng giải mã không ghi động cơ dùng chân micro:bit. Nếu sau khi đối chiếu bản gốc thấy P12 hoặc P15 còn gắn với
cầu H thứ hai thì phải sửa chỗ này, vì nó xung đột với đèn RGB và cổng nối tiếp.

## 3. Thư viện MicroPython của Yahboom

Thư viện được thêm vào MicroPython chính thức của micro:bit. Chúng tôi **không dùng lại mã của Yahboom**; chỉ ghi lại các
chức năng để SnapLab cung cấp tương đương bằng mã tự viết (xem `docs/kits/yahboom-superkit-design.md`).

### 3.1 Mô-đun `superbit` (mạch Super:bit)

| Chức năng | Tham số | Ghi chú |
|---|---|---|
| Điều khiển một động cơ | cổng (M1..M4), công suất −255..255, tham số thứ ba luôn là 0 | Dương = tiến, âm = lùi. Ý nghĩa tham số thứ ba không được giải thích |
| Điều khiển hai động cơ cùng lúc | hai cổng, hai công suất −255..255, tham số cuối luôn là 0 | Dùng cho xe hai bánh |
| Servo 180° | cổng (S1..S8), góc 0..180 | |
| Servo 270° | cổng (S1..S8), góc 0..270 | Tên hàm có hậu tố `_V2` |
| Động cơ bước | cổng (B1..B2), góc 0..360 | Không có tham số chiều hay số bước |

Hằng số cổng: `M1`..`M4`, `S1`..`S8`, `B1`..`B2`. Trang ghi giá trị trả về là không nêu. Không có hàm khởi tạo.
Trang có vài chỗ mâu thuẫn (tên thư viện khác dòng `import`, nhãn của động cơ bước ghi nhầm là "servo"), nên khi đối chiếu cần đọc bản PDF.

### 3.2 Mô-đun `ghandle` (tay cầm điều khiển)

4 nút màu (B1 đỏ, B2 xanh lá, B3 xanh dương, B4 vàng) trả về True khi đang bấm; cần xoay (joystick) có hàm kiểm tra hướng
(lên, xuống, trái, phải, nhấn, không hướng) và hai hàm đọc giá trị analog trục X và Y (không có dải giá trị).

### 3.3 Mô-đun `WOM_Sensor_Kit` ("Cube World": mô-đun cảm biến)

| Mô-đun | Cách đọc | Ghi chú |
|---|---|---|
| Đèn RGB | 3 kênh 0..1023, chân cố định P14, P13, P12 | Khác với 4 đèn RGB trên mạch Super:bit |
| Nút | trả 1 khi bấm | Chân đặt được |
| Cần xoay | trả 1 nếu đúng hướng | Chân X, Y đặt được |
| Ánh sáng | analog 0..1023; sáng hơn thì giá trị nhỏ hơn | |
| Hồng ngoại tránh vật | 0 là có vật, 1 là không | |
| Nhiệt độ - độ ẩm (DHT11) | °C, °F hoặc độ ẩm | Đọc cách nhau trên 1 giây |
| Siêu âm | hai chân Echo, Trig; ví dụ dùng pin3 và pin2 | Đơn vị và tầm đo không ghi |
| Màn hình số 4 chữ số | độ sáng 0..7, hiển thị 0..9999 | Chân SCL/SDA cố định; mô tả độ sáng mâu thuẫn |
| Hồng ngoại thân nhiệt (PIR) | trả 1 khi có người | Chân đặt được |
| Nhận màu | đỏ, lục, lam 0..255 | Chân SCL/SDA cố định |
| Servo 360° | chân và góc 0..360 | Chân đặt được |

## 4. Chức năng SnapLab cần hỗ trợ

1. Hai động cơ DC (xe hai bánh: M1, M2) với công suất −100..100.
2. Servo 180° và 270°.
3. Còi và 4 đèn RGB của mạch.
4. Đọc cảm biến siêu âm (và có thể ánh sáng, hồng ngoại, nhiệt độ - độ ẩm sau này).
5. Nút bấm A/B trên micro:bit; tay cầm là phần mở rộng sau.
6. Động cơ bước và camera WiFi: **chưa làm** ở đợt đầu.

## 5. Việc còn thiếu (cần đo hoặc hỏi)

1. Địa chỉ I2C thật của PCA9685 và tần số PWM (chạy lệnh quét I2C trên một mạch thật).
2. Ghép kênh động cơ M1..M4 và dấu của "tiến" (xác nhận bảng ở 2.3 bằng một lần thử).
3. Chân của còi và của 4 đèn RGB (kiểu đèn: có thể là WS2812, dùng một chân dữ liệu).
4. Số cổng cảm biến và chân của từng cổng.
5. Độ rộng xung cho servo 180° và 270° (hai loại khác nhau).
6. Giấy phép sử dụng của thư viện Yahboom (chúng tôi chỉ tự viết, không chép).

## 6. Nguồn

- Mục lục kit: <https://www.yahboom.net/study/buildingbit-super-kit> (danh sách 32 mô hình và các khóa học).
- 2.2 Super:bit expansion board: <https://www.yahboom.net/study/buildingbit-super-kit/3746>. Phần "Hardware distribution and parameters" của trang chỉ chứa hai hình, không có văn bản nên bảng cổng lấy từ PDF.
- 2.6 Superbit MicroPython API: <https://www.yahboom.net/study/buildingbit-super-kit/3749>.
- Superbit hardware interface manual (PDF): <http://www.yahboom.net/xiazai/superkit/Download/Superbit%20hardware%20interface%20manual.pdf>, bản sao trên GitHub của Yahboom: <https://github.com/YahboomTechnology/buildingbit-super-kit>. Chúng tôi đã đọc được phần chữ của PDF bằng cách giải mã phông; bản đối chiếu bằng mắt vẫn cần làm.
- Sách hướng dẫn lắp ráp: thư mục tải về do Yahboom cung cấp (Google Drive, xem GitHub trên). Dữ liệu từng bước đã được trích ở `work/<mô hình>/steps.draft.json` (xem `docs/manual-pipeline.md`).

*Truy cập các nguồn trên ngày 2026-11-23.*
