# Bài về nhà 4 — Câu hỏi hóc: vì sao `/img/deep/logo.jpg` vào regex dù có `^~ /img/`?

Trả lời bằng **phép thử**, không bằng lời: chạy 3 pha, mỗi pha chỉ đổi một chỗ trong `location`.

## Pha 1 — `^~` chỉ đặt trên `/img/`, `/img/deep/` là tiền tố thường

```
/img/deep/logo.jpg     -> REGEX-IMAGE
/img/logo.jpg          -> PREFIX-CARET-TILDE
```

`/img/deep/logo.jpg`: nginx chọn **tiền tố dài nhất** = `/img/deep/` (dài hơn `/img/`). Tiền tố đó **không** có `^~` → regex được xét → khớp ảnh → `REGEX-IMAGE`.

## Pha 2 — thêm `^~` cho chính `/img/deep/`

```
/img/deep/logo.jpg     -> PREFIX-CARET-LONGER
/img/logo.jpg          -> PREFIX-CARET-TILDE
```

Bây giờ tiền tố dài nhất (`^~ /img/deep/`) **có** `^~` → nginx dừng, không xét regex → `PREFIX-CARET-LONGER`.

## Pha 3 — bỏ `^~` ở `/img/` (chỉ còn tiền tố thường + regex)

```
/img/deep/logo.jpg     -> REGEX-IMAGE
/img/logo.jpg          -> REGEX-IMAGE
```

Không còn `^~` nào: cả hai đều để regex thắng, kể cả `/img/logo.jpg` (trước đó nhờ `^~ /img/` mới thoát regex).

## Kết luận

`^~` chỉ có hiệu lực khi nó nằm trên **chính tiền tố dài nhất khớp URI**. Nó không "che" cho các tiền tố con dài hơn; tiền tố con dài hơn mà không có `^~` lại mở đường cho regex. Ba pha trên là bằng chứng: cùng một URI, chỉ đổi vị trí `^~` là đổi kết quả.

(Đây cũng là lý do trong config bài về nhà 2 mình dùng `location /img/` cho `expires` thay vì regex ảnh — để không dính bẫy này.)
