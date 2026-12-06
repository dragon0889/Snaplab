---
name: manual-to-steps
description: Đọc các ảnh đã cắt từ sách hướng dẫn lắp ráp (work/<model>/layout.json, tiles/, panels/ do tools/manual-kit/extract.mjs tạo) và viết steps.draft.json — từng bước, chi tiết, số lượng, câu hướng dẫn tiếng Việt — đồng thời bổ sung danh mục chi tiết của kit (assets-src/manuals/kit-parts.json). Dùng khi chạy /manual-to-steps work/<model>, khi xử lý sách hướng dẫn Yahboom/Building:bit, hoặc khi cần trích bước lắp từ ảnh.
---

# Trích bước lắp từ ảnh sách hướng dẫn

Thư mục cần xử lý: `$ARGUMENTS` (dạng `work/<model>`, đã có `layout.json`). Làm **một** mô hình mỗi lần chạy.
Chạy không có người trực: không hỏi lại, ghi mọi điều chưa chắc vào `openQuestions` và `note`.

## Đầu vào
- `work/<model>/layout.json`: danh sách bước; mỗi bước có `tiles` (từng chi tiết trong ô liệt kê, ảnh phóng 2×,
  gồm hình chi tiết và chữ "×N") và `panels` (các khung hình của bước, thường 3: tách rời → đang lắp → đã lắp).
- `assets-src/manuals/kit-parts.json`: danh mục chi tiết đã biết của kit (`confirmed` = người đã duyệt,
  `candidate` = đề xuất trước đó). Có thể chưa tồn tại → tạo mới `{ "kit": "<tên kit>", "parts": [] }`.

## Cách làm
1. Đọc `layout.json` và `kit-parts.json`.
2. Với mỗi bước, mở **từng** ảnh tile (Read) và các panel của bước đó:
   - Số lượng: đọc chữ "×N" trên tile. Không đọc được → `qty` theo số chi tiết đếm trên panel đầu (tách rời), `confidence: "low"`.
   - Số trong vòng tròn (⑦, ⑮, ③…) là **độ dài**: thanh = số lỗ, trục = số đơn vị. Ghi vào `mark`; hai chi
     tiết khác số là **hai chi tiết khác nhau** dù hình giống hệt.
   - Màu là một phần của chi tiết: cùng hình khác màu = khác chi tiết.
3. Ghép với danh mục: so tile với `thumb` của các chi tiết cùng `kind`/màu/`mark` (mở ảnh thumb để so).
   - Khớp → dùng `id` đó; nếu chi tiết đó chưa có `thumb` (null), đặt `thumb` = đường dẫn tile này. Đã có trong danh mục nhưng chưa có `seenIn` của mô hình này → thêm `"<model>#<step>"`.
   - Không khớp → thêm chi tiết mới `status: "candidate"`, `thumb` = đường dẫn tile (từ gốc repo, vd.
     `work/<model>/tiles/s02-t3.png`). `id` dạng `yb-<loại>-<màu>[-<mark>]`, chữ thường, gạch nối
     (vd. `yb-beam-blue-7`, `yb-pin-black`, `yb-motor-red`).
   - `ldraw`: chỉ điền khi chắc (chốt 2780, thanh 7 lỗ 32524…); không chắc → `null` + ghi phương án ở `note`.
   - Linh kiện điện tử/riêng của hãng (động cơ, mạch micro:bit, cảm biến, bánh bi) → `kind: "electronic"`
     hoặc `"other"`, `ldraw: null`, và `anchor` gợi ý (`motorA`, `board`, `microbit`, `sonar`, `servo1`…).
   - **Không** đổi `status` của chi tiết `confirmed`, không xoá chi tiết nào.
4. Câu hướng dẫn `textVi` cho mỗi bước, nhìn các panel: một câu mệnh lệnh, ≤ 25 từ, cho học sinh 8–14 tuổi,
   nêu chi tiết + vị trí ("Cắm 8 chốt đen vào hai thanh 15 lỗ, rồi lắp khung trắng và hai động cơ đỏ lên trên.").
   Có lật/xoay mô hình thì nói rõ.
5. Ghi `work/<model>/steps.draft.json` (định dạng dưới), ghi `kit-parts.json`.
6. Chạy `node tools/manual-kit/validate.mjs work/<model>` và sửa tới khi **0 error** (warning được phép).
7. Trả lời cuối: số bước, số chi tiết, số chi tiết mới thêm vào danh mục, các câu hỏi mở.

## steps.draft.json
```json
{
  "model": "pretty-car",
  "steps": [
    { "step": 1, "textVi": "…", "parts": [
      { "tile": "tiles/s01-t1.png", "partId": "yb-pin-black", "qty": 8, "confidence": "high" },
      { "tile": "tiles/s01-t3.png", "partId": "yb-beam-blue-15", "qty": 2, "confidence": "medium", "note": "số ⑮ hơi mờ" }
    ] }
  ],
  "openQuestions": ["…"]
}
```
- Mỗi tile của bước xuất hiện **đúng một lần**; `tile` viết y như trong `layout.json`.
- `confidence`: `high` = đọc rõ số lượng và nhận ra chi tiết; `medium` = một trong hai chưa chắc; `low` = đoán.

## kit-parts.json — mỗi chi tiết
`{ "id", "nameVi", "kind": "technic|electronic|other", "ldraw": "2780"|null, "color", "mark": 7|null,
"status": "candidate|confirmed", "thumb", "anchor"?: "motorA", "seenIn": ["pretty-car#1"], "note"? }`

## Không được
- Đoán bừa mã LDraw để qua validate. Sửa `layout.json` hoặc ảnh trong `work/`. Đổi chi tiết `confirmed`.
