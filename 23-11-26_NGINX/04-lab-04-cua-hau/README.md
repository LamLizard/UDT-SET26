# Bài 4 — Cửa hậu (`proxy_pass` có "/" và không "/")

## Cấu hình

Hai quận chỉ khác nhau một dấu gạch chéo cuối trong `proxy_pass` (xem `config/proxy.conf`):

```nginx
location /api/ { proxy_pass http://127.0.0.1:8081/;  ...4 header... }
location /raw/ { proxy_pass http://127.0.0.1:8081; }
```

Backend: `python3 apps/backends.py BE-1 8081`.

## 1. `path` khác nhau thế nào?

| Gọi | Backend nhận |
| --- | --- |
| `GET /api/whoami` | JSON có `"path": "/whoami"` |
| `GET /raw/whoami` | text: `BE-1 đang phục vụ đường dẫn /raw/whoami` |

`proxy_pass` **có** `/`: phần URI khớp `location` (`/api/`) bị **thay** bằng `/`, chỉ phần còn lại (`whoami`) được ghép vào → backend thấy `/whoami`.
`proxy_pass` **không** có `/`: không thay gì, nginx gửi **nguyên request URI** → backend thấy `/raw/whoami`.

(Ghi chú: `backends.py` chỉ trả JSON khi path đúng bằng `/whoami`, nên ở lần `/raw/whoami` path được đọc từ câu text backend in ra — cùng một thông tin, khác định dạng.)

## 2. Header nginx thêm vào

Từ JSON của `/api/whoami`:

```
Host: 127.0.0.1                                   <- $host
X-Real-IP: 127.0.0.1                              <- $remote_addr
X-Forwarded-For: 127.0.0.1                        <- $proxy_add_x_forwarded_for
X-Forwarded-Proto: http                           <- $scheme
```

Ngoài ra còn `Connection: close` (nginx đóng kết nối tới upstream), `User-Agent`/`Accept` do curl gửi và được chuyển tiếp nguyên vẹn.

## 3. Bỏ `proxy_set_header Host $host;` thì sao?

Transcript phần 2: header `Host` mà app nhận là **`127.0.0.1:8081`** — tức `$proxy_host` (địa chỉ upstream), không phải `$host` mà client gọi.

Hệ quả với app thật: app dựng URL tuyệt đối, redirect, cookie domain, kiểm tra CSRF/origin, hoặc multi-tenant theo Host đều **sai** (trỏ về IP:port nội bộ). Vì vậy khi đặt nginx trước app, luôn phải chuyển `Host` và `X-Forwarded-*` — đây là hợp đồng tối thiểu giữa reverse proxy và app.

## Kết luận

Dấu `/` ở `proxy_pass` quyết định **path** app nhìn thấy; header `Host`/`X-Forwarded-*` quyết định **app có tin được nó đang bị truy cập từ đâu**. Thiếu một trong hai là app hoạt động "đúng HTTP" nhưng sai nghiệp vụ.
