const express = require('express');
const multer = require('multer');
const router = express.Router();
const {
  createWish,
  getMyWishes,
  getWishById,
  updateWish,
  deleteWish,
  getSurpriseBySlug,
} = require('../controllers/wishController');
const protect = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const handleMediaUpload = (req, res, next) => {
  upload.single('media')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'File size exceeds the 50 MB limit',
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload error',
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || 'Invalid media file',
    });
  });
};

// Public recipient route
router.get('/surprise/:slug', getSurpriseBySlug);

// Protected sender routes
router.post('/', protect, handleMediaUpload, createWish);
router.get('/', protect, getMyWishes);
router.get('/:id', protect, getWishById);
router.put('/:id', protect, handleMediaUpload, updateWish);
router.delete('/:id', protect, deleteWish);

module.exports = router;