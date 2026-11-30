# Bài 7 — Lá bùa reload (`nginx -t`)

## 1. `./nginx.sh test` in gì (nguyên văn)

```
2026/11/30 03:40:58 [emerg] 13138#13138: unknown directive "server_name_khong_hop_le" in /root/nginx-lab/conf/nginx.conf:114
nginx: configuration file /root/nginx-lab/conf/nginx.conf test failed
```

## 2. `reload` phản ứng thế nào?

```
2026/11/30 03:40:59 [emerg] 13142#13142: unknown directive "server_name_khong_hop_le" in /root/nginx-lab/conf/nginx.conf:114
```

Không có dòng `signal process started` như các lần reload thành công → **lệnh reload bị từ chối ngay khi parse conf**, không có tín hiệu nào được gửi cho master. Config cũ vẫn là config đang chạy.

## 3. `sau=` mấy?

```
truoc=200
sau=200
```

## 4. Vì sao nginx vẫn phục vụ dù file conf đã sai?

Vì nginx đã **parse conf vào RAM ngay lúc start/reload thành công trước đó**; master đang giữ cây cấu hình đã biên dịch và các worker đang phục vụ theo cây đó. Khi reload thất bại, master **bỏ bản mới**, giữ nguyên bản cũ — không có bước nào ghi đè cấu hình đang chạy. Chỉ `restart`/`stop` mới làm mất nó.

Hệ quả thực tế: file conf sai + reload = "không có chuyện gì xảy ra" (tốt), nhưng file conf sai + **restart** = nginx **không khởi động được** và website chết. Vì vậy quy tắc là `test` trước, `reload` sau, và giữ một bản backup (`/tmp/good.conf`) để hoàn nguyên.

## Kết luận

`nginx -t` là bước rẻ nhất trong toàn bộ quy trình vận hành: nó biến một sự cố "web chết" thành một dòng log đỏ. Reload chỉ là "nạp lại nếu parse được" — không bao giờ là "áp đặt bằng mọi giá".

## Ảnh bằng chứng

- `evidence/lab07-01-nginx-t.png` — dòng rác trong conf + `./nginx.sh test` báo lỗi
- `evidence/lab07-02-reload.png` — `reload` bị từ chối và `sau=200`
