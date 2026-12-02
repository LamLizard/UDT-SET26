const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Ảnh lưu vào server/uploads/ (folder này đã nằm trong .gitignore).
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Chỉ nhận ảnh; đuôi file lưu theo mimetype để express.static chọn đúng Content-Type.
const ALLOWED = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ALLOWED[file.mimetype]}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 1024 * 1024 }, // 1MB
  fileFilter: (req, file, cb) => {
    if (!ALLOWED[file.mimetype]) {
      const error = new Error('Chỉ nhận ảnh png, jpg, gif, webp');
      error.status = 400;
      cb(error);
      return;
    }
    cb(null, true);
  },
});

module.exports = upload;
