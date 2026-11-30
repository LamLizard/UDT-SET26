# Bài 3 — Bản đồ quận (`location`)

## Bảng dự đoán (điền TRƯỚC khi chạy) và kết quả thật

| Đường dẫn | Dự đoán | Chạy thật | Đúng/Sai |
| --- | --- | --- | --- |
| `/exact` | `EXACT` | `EXACT` | Đúng |
| `/exact/x` | `PREFIX-ROOT` | `PREFIX-ROOT` | Đúng |
| `/img/logo.jpg` | `PREFIX-CARET-TILDE` | `PREFIX-CARET-TILDE` | Đúng |
| `/img/deep/logo.jpg` | `REGEX-IMAGE` | `REGEX-IMAGE` | Đúng |
| `/logo.jpg` | `REGEX-IMAGE` | `REGEX-IMAGE` | Đúng |
| `/khac` | `PREFIX-ROOT` | `PREFIX-ROOT` | Đúng |

Dòng "gần như cả lớp đoán sai" là `/img/deep/logo.jpg`: trực giác nói "đã có `^~ /img/` thì mọi thứ dưới `/img/` đều bị chặn regex", nhưng thực tế nó **vào regex**.

## Giải thích riêng dòng `/img/deep/logo.jpg`

nginx không "duyệt từ trên xuống". Nó làm 2 bước:

1. Tìm **tiền tố dài nhất** khớp URI. Ứng viên ở đây là `^~ /img/` (khớp) và `/img/deep/` (khớp, **dài hơn**).
2. Tiền tố dài nhất thắng: `/img/deep/`. Chỉ khi **chính tiền tố dài nhất đó** có `^~` thì regex mới bị bỏ qua. Ở đây `/img/deep/` là tiền tố thường, nên nginx **vẫn xét regex** `~* \.(jpg|png)$` → khớp → trả `REGEX-IMAGE`.

Nói cách khác: `^~ /img/` bị "ghi đè" bởi tiền tố dài hơn không có `^~`. `^~` không phải thuộc tính lan xuống cả cây thư mục.

Chứng minh bằng phép thử ở bài về nhà 4 (`08-bai-ve-nha/04-cau-hoi-hoc`): thêm `^~` cho chính `/img/deep/` thì `/img/deep/logo.jpg` trả `PREFIX-CARET-LONGER`; bỏ `^~` ở `/img/` (chỉ còn tiền tố thường) thì cả `/img/logo.jpg` cũng rơi vào regex.

## Kết luận

Thứ tự thật của nginx: `=` → tiền tố dài nhất (nếu có `^~` thì dừng, không xét regex) → regex theo thứ tự trong file → tiền tố thường dài nhất → `/`. Hiểu sai chỗ "tiền tố dài nhất" là hiểu sai toàn bộ bài này.

## Ảnh bằng chứng

- `evidence/lab03-01-bang-du-doan.png` — bảng dự đoán đã điền + kết quả thật
- `evidence/lab03-02-ket-qua-curl.png` — vòng lặp `curl` trên 6 đường dẫn

> Ghi chú: ảnh trong `evidence/` là ảnh chụp màn hình terminal ở **lần chạy lại** cùng cấu hình (thời điểm khác `output.txt`), nên mốc thời gian trong ảnh khác mốc trong transcript; nội dung/kết quả giống nhau.
