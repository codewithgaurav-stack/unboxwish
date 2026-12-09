const express = require('express');
const router = express.Router();
const {
  sendRegisterOtp,
  verifyRegisterOtp,
  sendLoginOtp,
  verifyLoginOtp,
  getMe,
} = require('../controllers/authController');
const protect = require('../middleware/authMiddleware');

// Register 2-Step OTP Routes
router.post('/register/send-otp', sendRegisterOtp);
router.post('/register/verify-otp', verifyRegisterOtp);

// Login 2-Step OTP Routes
router.post('/login/send-otp', sendLoginOtp);
router.post('/login/verify-otp', verifyLoginOtp);

// Get Logged-in User Profile
router.get('/me', protect, getMe);

module.exports = router;