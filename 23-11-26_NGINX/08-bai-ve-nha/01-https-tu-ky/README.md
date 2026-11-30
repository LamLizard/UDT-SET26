# Bài về nhà 1 — HTTPS tự ký (cổng 8443)

## Cấu hình

```nginx
server {
    listen 8443 ssl;
    server_name localhost;

    ssl_certificate     tls/server.crt;
    ssl_certificate_key tls/server.key;

    location / { return 200 "HTTPS OK - self-signed\n"; }
}
```

Chứng chỉ tự tạo bằng openssl (2048-bit RSA, 365 ngày, CN=127.0.0.1):

```
openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
  -keyout conf/tls/server.key -out conf/tls/server.crt \
  -subj "/C=VN/ST=HCM/L=HCM/O=UDT/OU=SET2026/CN=127.0.0.1"
```

Lưu ý thực tế đã gặp: nginx 1.24 tính đường dẫn `ssl_certificate` **tương đối theo thư mục chứa file conf** — viết `conf/tls/server.crt` sẽ thành `/root/nginx-lab/conf/conf/tls/...` và báo `cannot load certificate`. Vì vậy dùng `tls/server.crt`.

## Bằng chứng

`curl -k -i https://127.0.0.1:8443/`:

```
HTTP/1.1 200 OK
Server: nginx/1.24.0 (Ubuntu)
Date: Mon, 30 Nov 2026 03:41:02 GMT
Content-Type: application/octet-stream
Content-Length: 23
Connection: keep-alive

HTTPS OK - self-signed
```

`openssl x509 -in conf/tls/server.crt -noout -subject -dates`:

```
subject=C = VN, ST = HCM, L = HCM, O = UDT, OU = SET2026, CN = 127.0.0.1
notBefore=Nov 30 03:41:00 2026 GMT
notAfter=Nov 30 03:41:00 2027 GMT
```

`openssl s_client -connect 127.0.0.1:8443 -servername 127.0.0.1`:

```
depth=0 C = VN, ST = HCM, L = HCM, O = UDT, OU = SET2026, CN = 127.0.0.1
verify error:num=18:self-signed certificate
verify return:1
CONNECTED(00000003)
---
Certificate chain
 0 s:C = VN, ..., CN = 127.0.0.1
   i:C = VN, ..., CN = 127.0.0.1     <- issuer = subject => tự ký
   a:PKEY: rsaEncryption, 2048 (bit); sigalg: RSA-SHA256
```

## Đọc kết quả

- `curl` phải có `-k` vì CA không tin chứng chỉ này (`verify error 18: self-signed`) — đúng bản chất "tự ký".
- `i:` (issuer) trùng `s:` (subject) → chứng chỉ do chính nó ký, không có CA nào bảo lãnh.
- TLS handshake vẫn thành công và HTTP vẫn chạy bình thường: HTTPS chỉ là TLS bọc HTTP, chứng chỉ tự ký chỉ ảnh hưởng bước **xác thực danh tính**, không ảnh hưởng mã hoá.

## Kết luận

Tự ký đủ để học/học lab và chạy nội bộ, nhưng trình duyệt sẽ cảnh báo đỏ vì không có chuỗi tin cậy. Thực tế dùng Let's Encrypt (certbot) hoặc cert nội bộ do CA của tổ chức cấp.
