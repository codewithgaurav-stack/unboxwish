const multer = require('multer');

const storage = multer.memoryStorage();

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB max

const allowedMimeTypes = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const fileFilter = (req, file, cb) => {
  const normalizedMime = (file.mimetype || '').split(';')[0].trim().toLowerCase();

  if (allowedMimeTypes.has(normalizedMime)) {
    cb(null, true);
  } else {
    const err = new Error(
      'Unsupported file format. Only audio and video files are allowed.'
    );
    err.statusCode = 400;
    cb(err, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

module.exports = upload;