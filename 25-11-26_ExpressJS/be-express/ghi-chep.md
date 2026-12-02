# Ghi chép bài tập tối 25/11 — Express core: đọc và debug code Express

- Môn: SET 2026 – UDT | BE Express | Mentor: Duy
- Máy chạy: Windows 11, `node -v` = **v26.5.1**, `npm -v` = 11.17.0; Express **5.3.0**, driver `mongodb` 7.9.1
- MongoDB: `mongod` 8.0.38 chạy local ở `mongodb://127.0.0.1:27017`
- `.env` (không commit, đã nằm trong `.gitignore`):
  - `MONGO_URL=mongodb://127.0.0.1:27017` — giữ nguyên địa chỉ từ bài MongoDB trước
  - `DB_NAME=express-liza` — database riêng cho bài này
- Server: `cd server && node server.js` → in `Đã nối MongoDB, database "express-liza"` và `Server đang chạy ở http://localhost:3000`
- Server Node thuần để so sánh: `PORT=3001 node node-thuan/server.js`

## Chuẩn bị — số đo lần đầu

```
$ node kiem-tra.js
...
PASS 9, FAIL 9.

$ node kiem-tra-btvn.js
...
PASS 2, FAIL 7.
```

Đúng như tài liệu: 9 bước FAIL nhưng chỉ 5 bug. Bản gốc được commit trước khi sửa: `ban goc be-express (chua sua bug)`.

---

# Bài 1 — Săn 5 bug

## Bảng dò bug

| Bước FAIL | Em đoán | Dừng ở file:dòng | Sửa ở file:dòng (1/3) | Cũ -> mới |
|---|---|---|---|---|
| 2. `GET /products/count` → 404 `Không có product này` | Message này chỉ có trong `getById` ⇒ `/count` bị route `/:id` bắt trước, Express lấy route khớp **đầu tiên** theo thứ tự đăng ký | `controllers/product-controller.js:46` (breakpoint ở `findById(req.params.id)`: `req.params.id` = `"count"`) → dòng 48 trả 404 | `routes/product-routes.js:9` | `router.get('/:id', getById)` đứng trước `router.get('/count', count)` -> đổi chỗ: `/count` trước, `/:id` sau |
| 7, 8, 12, 13, 14 (400 `Body phải là một object`) | 5 FAIL cùng một nguyên nhân: handler đọc `req.body` nhưng `req.body` là `undefined` ⇒ không ai parse JSON. Nghi `express.json()` đăng ký **sau** 3 router | `controllers/product-controller.js:55` (breakpoint: `req.body` = `undefined`, dù request có body JSON) | `server/app.js:15` | `app.use(express.json())` nằm sau `app.use('/products'…)` -> chuyển lên ngay sau `logRequest`, trước mọi router |
| 9. `POST /products` body JSON hỏng → 400 nhưng body là **trang HTML** | Không phải lỗi parse: `SyntaxError: entity.parse.failed` có trong terminal nhưng stack trace **không có file nào trong `server/`** ⇒ Express không coi `errorHandler` là error middleware ⇒ nghi thiếu tham số thứ 4 `next` | `middlewares/error-handler.js:5` (breakpoint dòng 6 không bao giờ dừng) | `middlewares/error-handler.js:5` | `function errorHandler(err, req, res)` -> `function errorHandler(err, req, res, next)` (Express nhận diện error middleware theo **arity = 4**) |
| 10. `DELETE /products/<id 1>` không token: 401 nhưng Bút bi **vẫn bị xoá** (`deleted: true`) | Response 401 đã gửi mà code vẫn chạy tiếp ⇒ middleware thiếu `return` sau khi trả lỗi, rơi xuống `next()`. Khớp với `Error [ERR_HTTP_HEADERS_SENT]` trong terminal | `middlewares/require-token.js:7-8` (sau dòng 6 vẫn chạy `next()`) | `middlewares/require-token.js:6` | `res.status(401).json({...})` -> `return res.status(401).json({...})` |
| 15. `GET /orders/<id 201>` có token → 404 `Không tìm thấy route` | Câu này của `notFound` ⇒ không route nào khớp. Router `/orders` (app.js:13) nhưng bên trong khai báo `'/orders/:id'` ⇒ URL đầy đủ thành `/orders/orders/:id`. Bước 16 vẫn 401 vì `router.use(requireToken)` chạy trước khi xét path | `middlewares/error-handler.js:2` (notFound) | `routes/order-routes.js:10` | `router.get('/orders/:id', getById)` -> `router.get('/:id', getById)` |

## Diễn biến từng bug (số PASS sau mỗi lần sửa)

| Lần | Sửa gì | Kết quả `node kiem-tra.js` | Commit |
|---|---|---|---|
| Bản gốc | — | PASS 9, FAIL 9 | `ban goc be-express (chua sua bug)` |
| Bug 1 | `/count` lên trước `/:id` | PASS 10, FAIL 8 (bước 2 hết FAIL) | `Bug 1: /products/count bi /:id bat truoc (buoc 2 het FAIL)` |
| Bug 2 | `express.json()` lên trước router | PASS 15, FAIL 3 (bước 7, 8, 12, 13, 14 hết FAIL) | `Bug 2: express.json() dang ky sau router nen req.body undefined (buoc 7,8,12,13,14 het FAIL)` |
| Bug 3 | thêm `next` vào `errorHandler` | PASS 16, FAIL 2 (bước 9 hết FAIL) | `Bug 3: errorHandler thieu tham so next nen khong phai error middleware (buoc 9 het FAIL)` |
| Bug 4 | `return` sau 401 | PASS 17, FAIL 1 (bước 10 hết FAIL) | `Bug 4: require-token gui 401 nhung thieu return nen van chay tiep (buoc 10 het FAIL)` |
| Bug 5 | `'/:id'` trong router `/orders` | **PASS 18, FAIL 0** (bước 15 hết FAIL) | `Bug 5: router /orders khai bao lai '/orders/:id' nen URL thanh /orders/orders/:id (buoc 15 het FAIL)` |

Bằng chứng thật lấy từ terminal server:

- Bug 3 — khi `errorHandler` còn 3 tham số, Express dùng handler mặc định của nó, client nhận HTML kèm stack trace; terminal không có dòng nào trỏ vào `server/`.
- Bug 4 — terminal in `Error [ERR_HTTP_HEADERS_SENT]: Cannot set headers after they are sent to the client`, stack đi qua `node_modules/router/index.js` sau khi controller `remove` đã chạy xong.

## Bài 1 xong khi

```
$ node kiem-tra.js
PASS 18, FAIL 0.

$ node so-sanh.js
giống 16/16 request (Express 200/400/401/404/409 khớp Node thuần từng request)
Giống 16, khác 0.
```

Ảnh chụp: `evidence/01-kiem-tra-pass-18.png`

---

# Bài 2 — Tự tìm hiểu: Morgan, Multer, express.static, CORS

Cài đặt: `npm install morgan multer cors` (express.static có sẵn trong Express).
Lần đầu chưa làm gì: `node kiem-tra-btvn.js` → **PASS 2, FAIL 7** (bước 6 và 8 PASS sẵn vì chưa có route thì 404, chưa có CORS thì cũng chưa có header).

## 2.1 Morgan — log request

**Format `dev` in ra những gì mà `logRequest` không in?**
`logRequest` cũ chỉ in `method` + `url` (`GET /products`). Morgan format `dev` in thêm **status code**, **thời gian xử lý (ms)** và **độ dài body (byte)**:

```
GET /products 200 7.906 ms - 876
POST /orders 201 17.551 ms - 256
POST /orders 409 7.668 ms - 37
GET /orders/000000000000000000000201 401 0.424 ms - 44
```

**Morgan in dòng log lúc request vừa tới hay lúc response đã gửi xong? Vì sao nó biết status?**
Lúc **response đã gửi xong**. Morgan gắn listener vào `res` (`res.writeHead` / sự kiện `finish` của response) rồi mới lấy `res.statusCode`, `res.getHeader('content-length')` và thời gian `Date.now() - start`. Nhờ vậy nó mới biết được status và tổng thời gian; nếu in ngay khi request tới thì chưa có status.

**Đã làm:** trong `server/app.js` thay `app.use(logRequest)` bằng `app.use(morgan('dev'))`, xoá `server/middlewares/log-request.js`.
**Kết quả:** terminal in mỗi request một dòng như trên, `node kiem-tra.js` vẫn **PASS 18, FAIL 0**.
Commit: `Bai 2.1 Morgan: thay logRequest bang morgan('dev'), xoa middlewares/log-request.js`

## 2.2 Multer — upload ảnh cho product

**Body gửi file có phải JSON không? Vì sao `express.json()` không đọc được nó?**
Không. Form có file gửi dạng `multipart/form-data` với một boundary ngăn cách các part; body là nhị phân chứ không phải text JSON. `express.json()` chỉ đọc body khi `Content-Type: application/json` (và tự bỏ qua mọi content-type khác), nên `req.body` rỗng và `req.file` không tồn tại. Multer đọc đúng boundary đó, tách từng part, lưu file và đặt thông tin file vào `req.file`.

**Multer báo file quá lớn hay sai loại bằng cách nào? Lỗi đó đi tới đâu trong server?**
Multer gọi `next(err)` — tức là đưa lỗi sang **error middleware** đặt cuối `app.js`, không tự trả response:
- quá `limits.fileSize` → `MulterError` với `err.code = 'LIMIT_FILE_SIZE'`
- `fileFilter` từ chối → lỗi do mình tạo trong `fileFilter` (`new Error('Chỉ nhận ảnh png, jpg, gif, webp')`, gắn `status = 400`)

Trong server này, `middlewares/error-handler.js` bắt `err.name === 'MulterError' || err.status === 400` và trả **400 JSON** (`Ảnh vượt quá 1MB` hoặc message của lỗi). Nếu không bắt, lỗi rơi vào nhánh 500 `Lỗi server`.

**Multer lưu file xong thì controller mới biết product có hay không. Product không có thì file đã lưu xử lý thế nào?**
Multer chạy xong (file đã nằm trong `server/uploads/`) rồi mới tới controller. Controller gọi `setImageUrl()`; nếu trả `null` (product không tồn tại/đã xoá mềm) thì `await fs.promises.unlink(req.file.path)` để xoá file vừa lưu, rồi trả **404**.

**Đã làm:**
- `server/middlewares/upload-image.js`: `multer.diskStorage` (destination `server/uploads/`, tự `mkdirSync`; `filename` = `Date.now()-random` + **đuôi theo mimetype**), `limits.fileSize = 1024 * 1024`, `fileFilter` chỉ nhận `image/png`, `image/jpeg`, `image/gif`, `image/webp`
- `server/routes/product-routes.js`: `router.post('/:id/image', requireToken, upload.single('image'), productController.uploadImage)`
- `server/controllers/product-controller.js`: `uploadImage()` — không có `req.file` → 400; product không có → `unlink` + 404; có → 200 kèm product
- `server/repositories/product-repository.js`: thêm `setImageUrl(id, imageUrl)` (ghi `imageUrl` dạng `/uploads/<tên file>`, trả product đã cập nhật)
- `server/middlewares/error-handler.js`: nhánh Multer → 400 JSON

**Kết quả:** bước 1, 3, 4, 5, 6 PASS (`node kiem-tra-btvn.js` → PASS 6, FAIL 3); `node kiem-tra.js` vẫn PASS 18.
Commit: `Bai 2.2 Multer: POST /products/:id/image (1MB, png/jpg/gif/webp, luu server/uploads, 404 thi xoa file)`

## 2.3 express.static — mở ảnh vừa upload

**Gắn `express.static` ở `/uploads` thì `GET /uploads/a.png` tìm file nào trên đĩa?**
Tìm file `<thư mục gốc của static>/a.png`, ở đây là `server/uploads/a.png` — vì `app.use('/uploads', express.static(path.join(__dirname, 'uploads')))` cắt tiền tố `/uploads` khỏi URL rồi ghép phần còn lại vào thư mục gốc. Đường dẫn có `..` bị chặn nên không thoát ra ngoài thư mục đó.

**Response trả ảnh có Content-Type gì, `express.static` dựa vào đâu để chọn?**
Dựa vào **đuôi file** (bảng MIME của `serve-static`/`mime-types`): `.png` → `image/png`, `.jpg` → `image/jpeg`, `.webp` → `image/webp`. Vì vậy `filename` của Multer phải giữ đuôi; nếu lưu tên không đuôi thì response rơi về `application/octet-stream` và trình duyệt không hiện ảnh.

**Đã làm:** `app.use('/uploads', express.static(path.join(__dirname, 'uploads')))` đặt trước router, **không** đi qua `requireToken` ⇒ `GET /uploads/<tên file>` mở được ảnh mà không cần token.
**Kết quả:** bước 2 PASS (200, `Content-Type: image/png`, đúng 77 byte của file đã gửi).
Commit: `Bai 2.3 express.static: GET /uploads/<ten file> tra anh, khong can token`

## 2.4 CORS — cho FE ở localhost:5173 gọi API

**`kiem-tra.js` gọi API không bị chặn gì. Vậy khi FE gọi sang server khác origin, ai chặn?**
**Trình duyệt** chặn, không phải server. Server vẫn trả 200 bình thường; trình duyệt so `Origin` của trang với `Access-Control-Allow-Origin` của response, thiếu/không khớp thì nó không cho JavaScript đọc response (fetch báo lỗi CORS). `curl`/`node` không có same-origin policy nên không bị chặn — đó là lý do `kiem-tra.js` chạy được mà FE lại lỗi.

**Request OPTIONS (preflight) là gì, khi nào trình duyệt gửi nó trước request thật?**
Là request "hỏi trước" gửi bằng method `OPTIONS`, kèm `Access-Control-Request-Method` và `Access-Control-Request-Headers`, để xem server có cho phép hay không; nếu 2xx và header cho phép khớp thì trình duyệt mới gửi request thật. Trình duyệt gửi preflight khi request **không "đơn giản"**: method khác GET/HEAD/POST; hoặc có header tùy biến (`Authorization`); hoặc `Content-Type` khác `application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain` (ví dụ `application/json`). Vì API này cần `Authorization: Bearer ...` nên mọi POST/PATCH/DELETE từ FE đều bị preflight trước.

**Option `origin` viết dạng chuỗi và dạng mảng khác nhau thế nào khi origin không được phép gọi tới?**
- Dạng **chuỗi** `origin: 'http://localhost:5173'`: `cors` **luôn** đặt `Access-Control-Allow-Origin: http://localhost:5173` cho mọi request, kể cả request có `Origin: http://localhost:4000`. Trình duyệt tự thấy không khớp và chặn — header vẫn có.
- Dạng **mảng** `origin: ['http://localhost:5173']`: `cors` so `Origin` của request với danh sách; khớp thì đặt `Access-Control-Allow-Origin: <origin của request>`, **không khớp thì không đặt header** (kèm `Vary: Origin`). Đây là cách "im lặng" đúng như đề yêu cầu.

Đo thật để chứng minh (cùng request `Origin: http://localhost:4000`, chỉ đổi kiểu khai báo):

```
dạng CHUỖI, Origin 4000 -> ACAO = "http://localhost:5173"
dạng MẢNG  (server thật) -> ACAO = null          (bước 8 của kiem-tra-btvn.js PASS)
```

**Đã làm:** `app.use(cors({ origin: ['http://localhost:5173'] }))` đặt **trước** các router (đặt sau router thì request đã vào handler, và preflight `OPTIONS /products` rơi vào `notFound`).
**Kết quả:** bước 7 PASS (`Allow-Origin: http://localhost:5173`), bước 8 PASS (origin 4000 không có header), bước 9 PASS (`OPTIONS` → `204`, `Allow-Methods` có `POST`, `Allow-Headers` có `authorization`, `content-type` → **PASS 9, FAIL 0**).
Commit: `Bai 2.4 CORS: chi cho http://localhost:5173 goi API (origin dang mang)`

---

# Kết quả cuối

| Lệnh | Kết quả | Ảnh |
|---|---|---|
| `node kiem-tra.js` | **PASS 18, FAIL 0** | `evidence/01-kiem-tra-pass-18.png` |
| `node kiem-tra-btvn.js` | **PASS 9, FAIL 0** | `evidence/02-kiem-tra-btvn-pass-9.png` |
| `node so-sanh.js` (Express 3000 vs Node thuần 3001) | **Giống 16, khác 0** | — |

Ghi chú nộp bài:
- `.env` **không** commit (đã có trong `.gitignore`); trước khi push đã chạy `git status` và không thấy `.env`.
- `uploads/` cũng nằm trong `.gitignore`; `kiem-tra-btvn.js` tự xoá các ảnh nó upload khi chạy xong.
- Mỗi bug 1 commit, mỗi phần Bài 2 một commit; commit gốc là `ban goc be-express (chua sua bug)`.
