# Bài về nhà 2 — Cache ảnh (`expires 30d`)

## Cấu hình

```nginx
location /img/ {
    root html;
    expires 30d;
}
```

(Không dùng `location ~* \.(jpg|png)$` cho phần này, vì bài 3 đã chứng minh regex có thể "cướp" request khỏi tiền tố.)

## Bằng chứng

`curl -s -I http://127.0.0.1:8080/img/logo.jpg`:

```
HTTP/1.1 200 OK
Server: nginx/1.24.0 (Ubuntu)
Date: Mon, 30 Nov 2026 03:41:16 GMT
Content-Type: image/jpeg
Content-Length: 185
Last-Modified: Mon, 30 Nov 2026 03:40:30 GMT
Connection: keep-alive
ETag: "6b0cf02e-b9"
Expires: Wed, 30 Dec 2026 03:41:16 GMT
Cache-Control: max-age=2592000
Accept-Ranges: bytes
```

- `Cache-Control: max-age=2592000` = 30 ngày × 24 × 3600 = **2.592.000 giây** → đúng `expires 30d`.
- `Expires: Wed, 30 Dec 2026` = thời điểm request + 30 ngày (30/11 → 30/12).
- `ETag` + `Last-Modified` vẫn còn → sau khi hết hạn, trình duyệt có thể gửi `If-None-Match`/`If-Modified-Since` và nhận **304** (không tải lại body).

## Điều chưa kiểm chứng

Mình chưa thử nhánh **304**: chưa gửi request kèm `If-None-Match`/`If-Modified-Since` để xem nginx trả 304 thật hay 200. Kết luận dưới đây chỉ dựa trên header của lần 200.

## Kết luận

`expires 30d` biến ảnh thành tài nguyên "cache được 30 ngày" — giảm tải băng thông và số request; nhưng nếu sau này thay ảnh mà giữ nguyên tên file, người dùng cũ vẫn thấy ảnh cũ tới 30 ngày. Cách xử lý: đổi tên file/`?v=hash` khi cập nhật, hoặc dùng `expires` ngắn hơn cho ảnh có thể thay đổi.
