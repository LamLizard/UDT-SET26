# Bài về nhà 3 — Chặn theo IP (`deny all; allow 127.0.0.1;`)

## Cấu hình

```nginx
location /private/ {
    allow 127.0.0.1;   # chi may chu (loopback) duoc vao
    deny  all;
    root  html;
}
```

Thứ tự quan trọng: nginx xét **từ trên xuống, gặp luật đầu tiên khớp là dừng**. `allow 127.0.0.1;` phải đứng trước `deny all;`, nếu đảo lại thì `deny all` chặn tất cả và dòng `allow` phía sau không bao giờ được xét.

## Bằng chứng (1 lần bị chặn + 1 lần được qua)

Cùng một file `html/private/secret.txt`, khác **nguồn** request:

```
tu 127.0.0.1   -> 200
tu 10.83.90.20 -> 403
```

- Gọi qua `127.0.0.1` (loopback) → khớp `allow` → 200, body: `NOI BO: chi 127.0.0.1 doc duoc file nay`.
- Gọi qua IP LAN của chính VM `10.83.90.20` → không khớp `allow` → rơi vào `deny all` → **403**.

Log tương ứng trong `logs/error.log`:

```
[error] access forbidden by rule, client: 10.83.90.20, server: localhost, request: "GET /private/secret.txt HTTP/1.1", host: "10.83.90.20:8080"
```

Chú ý: `$remote_addr` phân biệt được 2 lần gọi **dù cùng từ một máy** — vì nguồn là địa chỉ đích được chọn (127.0.0.1 vs 10.83.90.20).

## Kết luận

`deny`/`allow` làm việc trên **IP nguồn thật** (`$remote_addr`), không phải `X-Forwarded-For`. Nếu nginx nằm sau một proxy/CDN, `$remote_addr` sẽ là IP của proxy → phải dùng `real_ip_header`/`set_real_ip_from` trước khi tin vào `deny`, nếu không sẽ chặn nhầm hoặc cho qua nhầm. Đây cũng là lý do không nên dùng IP làm hàng rào bảo mật duy nhất.
