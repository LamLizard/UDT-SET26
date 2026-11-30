# Bài 1 — Mở cổng thành

## Kết quả chạy

`./nginx.sh test` → syntax is ok / test is successful; `./nginx.sh start` → mở cổng 8080 (không in gì).

`curl -i http://127.0.0.1:8080/` trả:

```
HTTP/1.1 200 OK
Server: nginx/1.24.0 (Ubuntu)
Date: Mon, 30 Nov 2026 03:38:03 GMT
Content-Type: application/octet-stream
Content-Length: 32
Connection: keep-alive

Cong thanh da mo. Day la bai 1.
```

`access.log` có **1 dòng** (mỗi request 1 dòng):

```
127.0.0.1 - - [30/Nov/2026:03:38:03 +0000] "GET / HTTP/1.1" 200 32 "-" "curl/8.5.0"
```

Một dòng log gồm 8 trường theo `log_format combined` (mặc định):

| Trường | Giá trị trong dòng trên | Ý nghĩa |
| --- | --- | --- |
| `$remote_addr` | `127.0.0.1` | IP client |
| `$remote_user` | `-` | user HTTP auth (không có) |
| `$time_local` | `[30/Nov/2026:03:38:03 +0000]` | thời điểm |
| `$request` | `"GET / HTTP/1.1"` | method + path + protocol |
| `$status` | `200` | mã trả về |
| `$body_bytes_sent` | `32` | số byte body đã gửi |
| `$http_referer` | `-` | trang giới thiệu |
| `$http_user_agent` | `"curl/8.5.0"` | client |

`ss -ltnp | grep 8080`:

```
LISTEN 0 511 0.0.0.0:8080 0.0.0.0:* users:(("nginx",pid=11692,fd=5),("nginx",pid=11691,fd=5))
```

→ master `11691` và worker `11692` cùng giữ socket 8080; `0.0.0.0` nghĩa là nghe mọi interface, không chỉ loopback.

## Câu hỏi: `Server: nginx/1.24.0 (Ubuntu)` hữu ích và rủi ro thế nào?

- **Hữu ích:** biết ngay đang nói chuyện với nginx bản nào, dễ đối chiếu tài liệu, dễ debug khi có proxy/CDN phía trước (nhìn header để biết request có tới nginx không), hỗ trợ người vận hành kiểm tra nhanh sau khi nâng cấp.
- **Rủi ro:** tiết lộ chính xác phiên bản và bản phân phối → kẻ tấn công tra thẳng CVE đúng bản đó thay vì phải dò; giảm chi phí trinh sát. Cách giảm: `server_tokens off;` (chỉ còn `Server: nginx`), hoặc dùng `more_clear_headers`/WAF để bỏ hẳn.

## Kết luận

Cổng 8080 mở đúng, mỗi request sinh đúng 1 dòng access log; header `Server` là "bản đồ phiên bản" miễn phí cho cả người quản trị và kẻ tấn công — nên tắt khi lên production.

## Ảnh bằng chứng

- `evidence/lab01-01-curl-headers.png` — header `curl -i` trả về
- `evidence/lab01-02-access-log.png` — `cat logs/access.log` + `wc -l`
- `evidence/lab01-03-ss-8080.png` — `ss -ltnp | grep 8080`

> Ghi chú: ảnh trong `evidence/` là ảnh chụp màn hình terminal ở **lần chạy lại** cùng cấu hình (thời điểm khác `output.txt`), nên mốc thời gian trong ảnh khác mốc trong transcript; nội dung/kết quả giống nhau.
