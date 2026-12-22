const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const MAX_MB = Number(process.env.UPLOAD_MAX_MB) || 5;
const MAX_BYTES = MAX_MB * 1024 * 1024;

const ALLOWED_MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Rename file on the server to prevent path traversal or name collisions
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype] || '.jpg';
    const randomName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, randomName);
  },
});

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TO_EXT[file.mimetype]) {
    const err = new Error('Only JPG and PNG images are allowed.');
    err.status = 400;
    return cb(err);
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_BYTES,
  },
});

/**
 * Wraps multer single-file upload so Multer errors return clean 400 JSON responses.
 */
function uploadSinglePhoto(fieldName) {
  const middleware = upload.single(fieldName);
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: `Photo must be ${MAX_MB} MB or smaller.` });
      }
      return res.status(err.status || 400).json({ error: err.message || 'Invalid file upload.' });
    });
  };
}

module.exports = { uploadSinglePhoto, UPLOADS_DIR };
