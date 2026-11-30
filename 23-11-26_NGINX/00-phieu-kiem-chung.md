# Phiếu kiểm chứng

> Khung + ví dụ. Học viên tự điền nội dung thật của mình (mục cuối bắt buộc ghi rõ phần nào do AI sinh).

## Thay đổi được chọn

(ghi 1 thay đổi cụ thể đã làm trong buổi lab, ví dụ: thêm `user root;` vào conf, đổi `proxy_pass` thêm `/`, bật `expires 30d`, ...)

## Bảng

| Mục | Nội dung của bạn |
| --- | --- |
| Thay đổi làm gì | |
| Bằng chứng (lệnh + kết quả) | |
| **Không** kiểm chứng được | |
| Điều kiện phản chứng | |
| Hậu quả nếu sai | |
| Ai sẽ phát hiện lỗi này? | |
| Phần nào do AI sinh | |

## Ví dụ đã điền (mẫu, không phải bài nộp)

| Mục | Nội dung |
| --- | --- |
| Thay đổi làm gì | Thêm `user root;` vào đầu `conf/nginx.conf` để worker đọc được file trong `/root/nginx-lab` (mặc định worker chạy `nobody`, `/root` là 700). |
| Bằng chứng (lệnh + kết quả) | Trước khi thêm: `curl -H 'Host: site-a.local' .../` → 200 nhưng là body của bài 1; `logs/error.log` có `stat() "/root/nginx-lab/html/site-b/" failed (13: Permission denied)` → 404. Sau khi thêm: site-a trả `Thành A` (94 byte), site-b trả `Thành B` (91 byte). |
| **Không** kiểm chứng được | Chưa thử trên máy chạy non-root (sinh viên thường): ở đó `user root;` bị bỏ qua kèm warning, và nếu home là 755 thì mọi thứ vẫn chạy mà không cần dòng này — tức là mình chưa chứng minh được dòng này vô hại ngoài môi trường root. |
| Điều kiện phản chứng | Nếu bỏ `user root;` mà site-a/site-b vẫn trả đúng nội dung (không có `Permission denied` trong error.log) thì kết luận "phải thêm `user root;`" là sai. |
| Hậu quả nếu sai | Nếu kết luận sai và copy sang máy khác: giảm an toàn (worker chạy root — mọi lỗ hổng đọc file thành đọc cả hệ thống) hoặc gây lỗi 404 khó hiểu nếu môi trường khác đi. |
| Ai sẽ phát hiện lỗi này? | Người chấm chạy lại trên máy khác; hoặc kỹ sư bảo mật thấy `user root;` trong review config; hoặc chính mình khi thấy warning `the "user" directive makes sense only if the master process runs with super-user privileges` trong log. |
| Phần nào do AI sinh | Toàn bộ phần chạy lệnh, chụp output và soạn bảng này do AI (trợ lý) thực hiện; học viên đọc lại, kiểm tra trên máy và chịu trách nhiệm nội dung. |
