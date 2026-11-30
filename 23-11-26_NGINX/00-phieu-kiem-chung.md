# Phiếu kiểm chứng

- Học viên: Dương Vĩ Lâm
- Môi trường: Ubuntu 24.04 LTS, **nginx/1.24.0 (Ubuntu)**, lab tại `~/nginx-lab`, cổng 8080
- Thay đổi thuộc bài: A4 — Cửa hậu (`04-lab-04-cua-hau/`)

| Mục | Nội dung của bạn |
| --- | --- |
| Thay đổi làm gì | Trong `location /api/` của `conf/nginx.conf`, thêm dấu `/` vào cuối `proxy_pass`: từ `proxy_pass http://127.0.0.1:8081;` thành `proxy_pass http://127.0.0.1:8081/;`. Quận `/raw/` giữ nguyên **không** có `/` để làm đối chứng. |
| Bằng chứng (lệnh + kết quả) | `./nginx.sh test` → `syntax is ok` / `test is successful`; `./nginx.sh reload` → `signal process started`. Sau đó: `curl -s http://127.0.0.1:8080/api/whoami` → `"path": "/whoami"`; `curl -s http://127.0.0.1:8080/raw/whoami` → `BE-1 đang phục vụ đường dẫn /raw/whoami`. Tức là `/api/` bị **cắt** tiền tố, `/raw/` thì **giữ nguyên** URI. Toàn bộ transcript: `04-lab-04-cua-hau/output.txt`. |
| **Không** kiểm chứng được | Mình chỉ thử với `location` có `/` ở cuối (`/api/`), **chưa thử** trường hợp `location /api` không có `/` cuối — nên chưa biết nếu bỏ `/` ở location thì nginx còn cắt được tiền tố hay không. Cũng **chưa thử** request có query string (`/api/whoami?x=1`) hoặc path percent-encoded, và chưa thử upstream trả `Location:` dạng tương đối. Vì vậy mình chưa dám kết luận cấu hình này đúng cho mọi kiểu URL. |
| Điều kiện phản chứng | Nếu `curl /api/whoami` mà JSON trả về `"path": "/api/whoami"` (backend vẫn thấy tiền tố) thì kết luận “thêm `/` làm nginx cắt tiền tố” là **sai**. Tương tự, nếu `/raw/whoami` trả `"path": "/whoami"` thì phần đối chứng cũng sai. |
| Hậu quả nếu sai | Nếu kết luận sai và áp vào app thật: hoặc mất toàn bộ tiền tố → app nhận `/whoami` thay vì `/api/whoami` → **404 hàng loạt** ở mọi endpoint (nhìn như “API chết” dù backend vẫn sống); hoặc giữ thừa tiền tố → app không khớp route, cũng 404. Nghiêm trọng hơn: nếu là API có version trong path (`/api/v1/...`) mà cắt sai một cấp thì request rơi vào nhầm phiên bản → **trả dữ liệu sai** thay vì lỗi, khó phát hiện hơn 404. |
| Ai sẽ phát hiện lỗi này? | (1) Dev backend thấy log app toàn `GET /whoami 404` trong khi nginx trả 200/502 — dấu hiệu path bị cắt; (2) QA/test API thấy endpoint trả 404 ngay sau khi triển khai; (3) người review `proxy_pass` biết luật “có `/` thì thay tiền tố”; (4) dashboard/monitoring thấy tỉ lệ 4xx của upstream tăng đột ngột trong khi traffic nginx không đổi. |
| Phần nào do AI sinh | AI **chỉ** làm phần ghi chép: chạy lệnh để lưu `output.txt`, chụp ảnh `evidence/`, và soạn lại câu chữ của phiếu/README từ kết quả đó. Việc sửa `conf/nginx.conf`, `./nginx.sh test`, `./nginx.sh reload`, gọi `curl` và đọc kết quả là do **tôi** trực tiếp làm trên máy lab. |
