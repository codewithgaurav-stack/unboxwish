const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Otp = require('../models/Otp');
const { sendOtpEmail } = require('../utils/sendNotification');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_OTP_ATTEMPTS = 5;
const OTP_TTL_MS = 10 * 60 * 1000;

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

const generateOtpCode = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

// @route   POST /api/auth/register/send-otp
const sendRegisterOtp = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const passwordSalt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, passwordSalt);

    const otp = generateOtpCode();
    const otpSalt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(otp, otpSalt);

    await Otp.deleteMany({ email: normalizedEmail, purpose: 'register' });

    await Otp.create({
      email: normalizedEmail,
      purpose: 'register',
      otpHash,
      payload: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
      },
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });

    await sendOtpEmail(normalizedEmail, otp, 'Registration');

    return res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please verify to complete registration.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while sending registration OTP',
      error: error.message,
    });
  }
};

// @route   POST /api/auth/register/verify-otp
const verifyRegisterOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== 'string' ||
      typeof otp !== 'string' ||
      !email.trim() ||
      !otp.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const otpRecord = await Otp.findOne({
      email: normalizedEmail,
      purpose: 'register',
    });

    if (!otpRecord || otpRecord.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired or invalid. Please request a new one.',
      });
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return res.status(429).json({
        success: false,
        message: 'Too many invalid attempts. Please request a new OTP.',
      });
    }

    const isMatch = await bcrypt.compare(otp.trim(), otpRecord.otpHash);
    if (!isMatch) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${MAX_OTP_ATTEMPTS - otpRecord.attempts} attempts left.`,
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const { name, passwordHash } = otpRecord.payload;

    // Ensure User.js pre('save') does not double-hash an already hashed password
    const user = await User.create({
      name,
      email: normalizedEmail,
      password: passwordHash,
    });

    await Otp.deleteOne({ _id: otpRecord._id });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error during registration OTP verification',
      error: error.message,
    });
  }
};

// @route   POST /api/auth/login/send-otp
const sendLoginOtp = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const otp = generateOtpCode();
    const otpSalt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(otp, otpSalt);

    await Otp.deleteMany({ email: normalizedEmail, purpose: 'login' });

    await Otp.create({
      email: normalizedEmail,
      purpose: 'login',
      otpHash,
      payload: { userId: user._id },
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });

    await sendOtpEmail(normalizedEmail, otp, 'Login');

    return res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please verify to login.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while sending login OTP',
      error: error.message,
    });
  }
};

// @route   POST /api/auth/login/verify-otp
const verifyLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== 'string' ||
      typeof otp !== 'string' ||
      !email.trim() ||
      !otp.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const otpRecord = await Otp.findOne({
      email: normalizedEmail,
      purpose: 'login',
    });

    if (!otpRecord || otpRecord.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired or invalid. Please login again.',
      });
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return res.status(429).json({
        success: false,
        message: 'Too many invalid attempts. Please login again.',
      });
    }

    const isMatch = await bcrypt.compare(otp.trim(), otpRecord.otpHash);
    if (!isMatch) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${MAX_OTP_ATTEMPTS - otpRecord.attempts} attempts left.`,
      });
    }

    const user = await User.findById(otpRecord.payload.userId).select('-password');
    if (!user) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    await Otp.deleteOne({ _id: otpRecord._id });

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error during login OTP verification',
      error: error.message,
    });
  }
};

// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching user profile',
      error: error.message,
    });
  }
};

module.exports = {
  sendRegisterOtp,
  verifyRegisterOtp,
  sendLoginOtp,
  verifyLoginOtp,
  getMe,
};