# Nginx Lab — Dương Vĩ Lâm

## Thông tin

- Học viên: Dương Vĩ Lâm
- Ngày nộp: 30/11/2026
- Môi trường: **Ubuntu 24.04 LTS** (VM riêng `class-10`, IP `10.83.90.20`), **nginx/1.24.0 (Ubuntu)**, OpenSSL 3.0.13, curl 8.5.0, Python 3.12.3
- Lab chạy trong `~/nginx-lab` (thực tế `/root/nginx-lab`) bằng tài khoản **root**: không sửa `/etc/nginx`, không đụng nginx hệ thống (nginx hệ thống vẫn chạy ở cổng 80, lab chỉ dùng 8080 + 8443)

## Checklist

- [x] A1 — Mở cổng thành — `01-lab-01-mo-cong-thanh/`
- [x] A2 — Hai thành trên một cổng — `02-lab-02-hai-thanh-mot-cong/`
- [x] A3 — Bản đồ quận — `03-lab-03-ban-do-quan/`
- [x] A4 — Cửa hậu — `04-lab-04-cua-hau/`
- [x] A5 — Hai xưởng + SPA — `05-lab-05-hai-xuong-spa/`
- [x] A6 — Ba con quái — `06-lab-06-ba-con-quai/` (kèm `nhom.md`)
- [x] A7 — Lá bùa reload — `07-lab-07-reload/`
- [ ] B — Phiếu kiểm chứng — `00-phieu-kiem-chung.md` (có khung + ví dụ, **phần nội dung học viên tự điền**)
- [x] C1 — Bài về nhà 1: HTTPS tự ký — `08-bai-ve-nha/01-https-tu-ky/`
- [x] C2 — Bài về nhà 2: Cache ảnh — `08-bai-ve-nha/02-cache-anh/`
- [x] C3 — Bài về nhà 3: Chặn theo IP — `08-bai-ve-nha/03-chan-theo-ip/`
- [x] C4 — Bài về nhà 4: Câu hỏi hóc — `08-bai-ve-nha/04-cau-hoi-hoc/`

## Cách chạy lại

```bash
# 1) nginx đã có sẵn: nginx/1.24.0 (Ubuntu); nếu chưa: sudo apt install -y nginx

# 2) dựng "thành phố" lab (setup.sh + backends.py lấy từ phụ lục A của tài liệu lab)
mkdir -p ~/nginx-lab-src && cd ~/nginx-lab-src
# chép setup.sh và backends.py vào đây
bash setup.sh
cd ~/nginx-lab

# 3) chạy lại đúng cấu hình tổng hợp của bài nộp
cp <repo>/23-11-26_NGINX/09-config-tong-hop/nginx.conf conf/nginx.conf
# chứng chỉ tự ký phải tồn tại trước khi test:
mkdir -p conf/tls
openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
  -keyout conf/tls/server.key -out conf/tls/server.crt \
  -subj "/C=VN/ST=HCM/L=HCM/O=UDT/OU=SET2026/CN=127.0.0.1"

# 4) backend cho các bài proxy (bài 4, 5, 6)
nohup python3 apps/backends.py BE-1 8081 >/dev/null 2>&1 &
nohup python3 apps/backends.py BE-2 8082 >/dev/null 2>&1 &

# 5) bật lab (không cần root nếu thư mục lab đọc được bởi user của bạn)
./nginx.sh test
./nginx.sh start

# 6) kiểm tra nhanh
curl -i http://127.0.0.1:8080/
curl -s -H 'Host: site-a.local' http://127.0.0.1:8080/    # (cần config bài 2)
curl -k -i https://127.0.0.1:8443/
curl -s -I http://127.0.0.1:8080/img/logo.jpg
curl -s http://127.0.0.1:8080/private/secret.txt
```

Mỗi bài có `commands.txt` (đúng lệnh đã chạy, theo thứ tự) và `output.txt` (nguyên văn output terminal của lần chạy đó). `config/` chỉ chứa đoạn config liên quan bài đó; `09-config-tong-hop/` chứa bản đầy đủ để chạy lại + `nginx-T.txt` (output của `./nginx.sh show`).

## Ba điều môi trường đã gặp thật khi làm

1. **`user root;`** — lab nằm trong `/root` (mode 700) nên worker mặc định (`nobody`) không `stat()` được file tĩnh: `stat() "/root/nginx-lab/html/site-b/" failed (13: Permission denied)` → site-a/site-b trả 404. Thêm `user root;` ở đầu conf (master đang chạy root) thì đúng ngay. Trên máy chạy non-root, dòng này bị bỏ qua kèm warning nên vô hại.
2. **`ssl_certificate` là đường dẫn tương đối theo thư mục chứa conf** — viết `conf/tls/server.crt` sẽ thành `/root/nginx-lab/conf/conf/tls/...` và báo `cannot load certificate`; đúng phải là `tls/server.crt`.
3. **Sau `reload` phải chờ** — worker cũ còn phục vụ nốt vài kết nối, nên ngay sau reload có request rơi vào worker cũ (gặp thật ở bài 2: curl `Host: site-a.local` vẫn trả body của bài 1). Các bài sau mình thêm `sleep 2` sau reload.

## Bảng tóm tắt kết quả

| Bài | Kết quả chính |
| --- | --- |
| 1 | 200, `Server: nginx/1.24.0 (Ubuntu)`, access.log 1 dòng, `ss` thấy 8080 |
| 2 | site-a 200 (94B), site-b 200 (91B), hello.txt 200 (10B), Host lạ → 444 (curl exit 52), log `444 0` |
| 3 | `/exact`→EXACT, `/exact/x`→PREFIX-ROOT, `/img/logo.jpg`→PREFIX-CARET-TILDE, **`/img/deep/logo.jpg`→REGEX-IMAGE**, `/logo.jpg`→REGEX-IMAGE, `/khac`→PREFIX-ROOT |
| 4 | `/api/whoami` → path `/whoami`; `/raw/whoami` → path `/raw/whoami`; bỏ `Host $host` → backend thấy `Host: 127.0.0.1:8081` |
| 5 | round-robin BE-1,BE-2,BE-1,BE-2,BE-1,BE-2; tắt BE-2 → `200 200 200 200 200 200`; `/app/dashboard` 200, bỏ `try_files` → 404 |
| 6 | 413 / 504 (time≈1.0s) / 502 + 3 dòng log tương ứng |
| 7 | `test` báo `unknown directive ... :114`, reload bị từ chối, `sau=200` |
| C1 | `curl -k https://127.0.0.1:8443/` → 200; s_client `verify error 18: self-signed` |
| C2 | `Cache-Control: max-age=2592000`, `Expires: Wed, 30 Dec 2026` |
| C3 | 127.0.0.1 → 200, 10.83.90.20 → 403 (`access forbidden by rule`) |
| C4 | 3 pha: REGEX-IMAGE → PREFIX-CARET-LONGER (thêm `^~`) → REGEX-IMAGE (bỏ `^~`) |

## Dọn dẹp

```bash
cd ~/nginx-lab && ./nginx.sh stop
pkill -f 'apps/backends.py'
```
