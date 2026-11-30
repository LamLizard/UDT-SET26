# Bài 5 — Hai xưởng (upstream) và ứng dụng một trang (SPA)

## Nhiệm vụ A — 6 lần gọi `/farm/whoami`

```
  "backend": "BE-1"
  "backend": "BE-2"
  "backend": "BE-1"
  "backend": "BE-2"
  "backend": "BE-1"
  "backend": "BE-2"
```

→ **round-robin** (mặc định của `upstream` trong nginx): lần lượt 1→2→1→2. Đây là cân bằng tải không trạng thái, mỗi request sang một server theo vòng; đổi bằng `least_conn`, `ip_hash` hoặc `hash $request_uri consistent` nếu cần.

## Nhiệm vụ C — tắt BE-2 rồi gọi lại 6 lần

```
200 200 200 200 200 200
```

→ vẫn **200 hết**, không có 502 nào lọt ra client. Nhờ:

```nginx
proxy_next_upstream error timeout http_502;
proxy_connect_timeout 1s;
proxy_read_timeout 2s;
```

Khi server đầu trong upstream chết (connection refused = `error`), nginx **thử server kế tiếp** trong cùng upstream. `proxy_connect_timeout 1s` giới hạn thời gian chờ kết nối để không treo request. Nếu bỏ `proxy_next_upstream`, nginx trả 502 ngay cho client.

## Nhiệm vụ B — SPA

`/app/dashboard` → `HTTP/1.1 200 OK`, `Content-Type: text/html`, `Content-Length: 107` (chính là `html/app/index.html`), URL trên trình duyệt **không đổi**.

Bỏ `try_files $uri /app/index.html;` (phần 2 của transcript) → `HTTP/1.1 404 Not Found`, vì `html/app/dashboard` không tồn tại và không còn ai "đỡ" về `index.html`.

`try_files $uri /app/index.html` = thử file thật trước, không có thì trả index để router phía client tự xử lý — đó là toàn bộ bí quyết chạy SPA sau nginx.

## Kết luận

`upstream` cho cân bằng tải + chịu lỗi (nhờ `proxy_next_upstream`), `try_files` cho SPA. Cả hai đều là "một dòng cấu hình đổi hẳn hành vi".
