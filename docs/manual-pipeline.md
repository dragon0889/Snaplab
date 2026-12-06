# Sách hướng dẫn → dữ liệu bước lắp (chạy local)

Biến ảnh từng trang sách hướng dẫn (Yahboom Building:bit…) thành `steps.draft.json` cho mỗi mô hình và một danh mục
chi tiết của kit (`kit-parts.json`) — **không cần ảnh chụp cả bộ kit**: danh mục tự lớn dần qua từng mô hình.

```
assets-src/manuals/<model>/*.jpg ──extract.mjs──▶ work/<model>/layout.json + tiles/ + panels/      (không AI)
                                 ──claude -p /manual-to-steps──▶ steps.draft.json + kit-parts.json  (Claude đọc ảnh)
                                 ──validate.mjs──▶ lỗi cấu trúc / cảnh báo                         (không AI)
                                 ──review.mjs──▶ work/<model>/review.html, work/catalog.html        (người duyệt)
```
Sau đó: người lắp mô hình trong BrickLink Studio theo `review.html` → `pack-ldraw.mjs` → `BrickAssembly`
(xem `docs/ldraw-pipeline.md`).

## Cài đặt (một lần)
1. Chép kit vào gốc repo SnapLab (`tools/manual-kit/`, `.claude/skills/manual-to-steps/`, `assets-src/manuals/kit-parts.json`).
2. `cd tools/manual-kit && npm install` (cài `sharp` riêng cho công cụ, không đụng tới app) và `npm test`.
3. `.gitignore` thêm:
   ```
   work/
   assets-src/manuals/*/
   ```
   (ảnh sách là của nhà sản xuất — không đưa lên git; `kit-parts.json` thì commit.)
4. Claude Code đã đăng nhập (`claude` chạy được trong terminal).

## Chuẩn bị ảnh
- Mỗi mô hình một thư mục, tên ngắn không dấu: `assets-src/manuals/pretty-car/`, `…/mobile-shooter/`.
- Ảnh đặt tên theo thứ tự trang (`p13.jpg`, `p14.jpg`… hoặc `01.png`, `02.png`…). Ảnh nguyên trang, không cắt, càng
  nét càng tốt (bản 3248×2480 của Yahboom là chuẩn; ảnh nhỏ hơn vẫn chạy nhờ `refWidth`).
- Ảnh chụp điện thoại (nghiêng, bóng): nên scan/chụp thẳng; màu nền ô liệt kê phải còn giữ được.

## Chạy
```bash
node tools/manual-kit/run-all.mjs --only pretty-car          # thử một mô hình
node tools/manual-kit/run-all.mjs                            # tất cả (mô hình đã xong được bỏ qua)
node tools/manual-kit/run-all.mjs --only pretty-car --force  # chạy lại
node tools/manual-kit/run-all.mjs --budget 2                 # chặn chi phí mỗi mô hình (USD, khi dùng API key)
```
Mở `work/<model>/review.html` để duyệt từng bước; mở `work/catalog.html` để duyệt danh mục, rồi sửa
`status: "confirmed"` (và `ldraw`) trong `kit-parts.json`. Các mô hình sau sẽ dùng chi tiết đã xác nhận.

## Nhà sản xuất khác
Bố cục khác Yahboom → tạo `tools/manual-kit/profiles/<hãng>.json` (đo màu nền ô liệt kê và màu viền khung bước,
`refWidth` = chiều rộng ảnh đã đo) và chạy `extract.mjs <dir> --profile <hãng>`. Sách không có khung/ô màu rõ ràng
thì bước cắt ảnh không dùng được; khi đó cho Claude đọc nguyên trang (chậm hơn, kém chính xác hơn).

## Đã kiểm chứng
- Thuật toán cắt chạy trên 3 trang thật của "1.2 Pretty car": đúng 18 khung, 6 ô liệt kê, 21 chi tiết, chia đúng 6 bước.
- Gộp chi tiết trùng bằng so khớp ảnh (`lib/hash.mjs`) **không** đủ tin cậy (Yahboom vẽ thanh 7 lỗ và 15 lỗ cùng
  cỡ, chỉ khác số trong vòng tròn) → chỉ là công cụ phụ; nhận diện giao cho Claude + người duyệt.
- Chưa chạy `extract.mjs` (phần đọc/ghi ảnh bằng sharp) và `claude -p` trên máy thật — chạy `--only pretty-car` trước.
