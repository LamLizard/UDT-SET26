# Bài 6 — Ba con quái (413 / 502 / 504)

Nhóm: **1 người — Dương Vĩ Lâm** (xem `nhom.md`). Cả 3 con quái đều được dựng và ghi lại trên cùng một VM.

## Bảng bắt buộc

| Quái | Mã | Câu log (trong `logs/error.log`) | App có sống không? | Sửa bằng directive nào |
| --- | --- | --- | --- | --- |
| 413 — body quá lớn | **413** | `client intended to send too large body: 4096 bytes, client: 127.0.0.1, server: localhost, request: "POST /upload/x HTTP/1.1"` | **Sống** — request bị chặn ngay ở nginx, app không hề nhận được gì | `client_max_body_size` (nâng lên, ví dụ `10m`; đặt ở `server`/`location`/`http`) |
| 504 — upstream trả lời chậm | **504** (time≈1.0s) | `upstream timed out (110: Connection timed out) while reading response header from upstream, ... upstream: "http://127.0.0.1:8081/slow"` | **Sống** — BE-1 vẫn chạy, chỉ ngủ 5s; nginx bỏ chờ sau 1s | `proxy_read_timeout` (và `proxy_connect_timeout` nếu chậm ở bước kết nối); hoặc sửa app trả lời nhanh hơn |
| 502 — không kết nối được upstream | **502** | `connect() failed (111: Connection refused) while connecting to upstream, ... upstream: "http://127.0.0.1:8099/broken/"` | **Không** — không có process nào nghe cổng 8099 | `proxy_pass` trỏ đúng cổng/địa chỉ; hoặc khởi động backend; thêm `proxy_next_upstream` nếu có server dự phòng |

Số liệu thật từ `output.txt`:

```
413
code=504 time=1.001702
502
```

## Phân biệt nhanh

- **413**: lỗi **client gửi quá to** — nginx từ chối trước khi đọc hết body; app không liên quan.
- **502**: lỗi **kết nối** tới upstream — sai cổng, backend chết, firewall.
- **504**: **kết nối được nhưng chờ quá lâu** — backend sống nhưng chậm (hoặc bị treo).

Ba mã này chỉ vào nhầm nhau khi người đọc không phân biệt "không nối được" (502) với "nối được nhưng không kịp trả lời" (504).

## Kết luận

Mỗi con quái có đúng một directive chịu trách nhiệm: `client_max_body_size` (413), `proxy_pass` (502), `proxy_read_timeout` (504). Đọc dòng log là biết ngay phải sửa cái nào.
