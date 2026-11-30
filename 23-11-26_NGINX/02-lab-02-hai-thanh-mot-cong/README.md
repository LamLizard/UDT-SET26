# Bài 2 — Hai thành trên một cổng

## Cấu hình

3 khối `server` trong cùng `http{}`: `default_server` trả **444**, `site-a.local` → `html/site-a`, `site-b.local` → `html/site-b` (xem `config/site-a-site-b.conf`).

## Kết quả 4 lệnh curl

| Lệnh | Kết quả |
| --- | --- |
| `Host: site-a.local` → `/` | `200 OK`, 94 byte: `<h1>Thành A</h1>...` |
| `Host: site-b.local` → `/` | `200 OK`, 91 byte: `<h1>Thành B</h1>...` |
| `Host: site-a.local` → `/hello.txt` | `200 OK`, 10 byte: `STATIC-OK` |
| `Host: khong-ton-tai` → `/` | **không có HTTP response**: `curl: (52) Empty reply from server` |

Lệnh thứ tư khác ba lệnh đầu ở chỗ **không có dòng trạng thái nào**: nginx trả mã 444 rồi đóng luôn kết nối mà không gửi header/body, nên curl báo "Empty reply from server" (exit code 52).

Dòng log của lần thứ tư (dòng cuối trong `tail -5 logs/access.log`):

```
127.0.0.1 - - [30/Nov/2026:03:38:13 +0000] "GET / HTTP/1.1" 444 0 "-" "curl/8.5.0"
```

→ nginx **vẫn ghi log** với mã `444` và `0` byte gửi đi. 444 không phải mã chuẩn của HTTP; nó là "close connection without response" của nginx.

## Bỏ header Host thì rơi vào thành nào?

`curl http://127.0.0.1:8080/` (không đặt `-H 'Host: ...'`) → curl vẫn gửi `Host: 127.0.0.1:8080`. Chuỗi này **không khớp** `site-a.local` hay `site-b.local` nên nginx dùng khối `default_server` → trả **444** (`curl: (52) Empty reply from server`, đúng như transcript).

Vì sao: HTTP/1.1 bắt buộc có `Host`, nên "bỏ Host" trên thực tế chỉ là "Host không khớp"; nginx chọn `server` theo `Host` + `listen`, không khớp thì về `default_server` — đây chính là lý do phải luôn khai báo một `default_server` biết từ chối (444) thay vì để nginx tự chọn server đầu tiên trong file.

## Kết luận

`server_name` là bộ định tuyến theo tên miền; `default_server` + 444 là "cửa đóng im lặng" cho traffic không khớp — không tốn băng thông, không lộ nội dung, nhưng vẫn để lại vết trong access log.
