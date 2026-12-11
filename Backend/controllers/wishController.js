const cloudinary = require('../config/cloudinary');
const Wish = require('../models/Wish');
const { normalizePhoneNumber } = require('../utils/whatsappService');

const ALLOWED_THEME_STYLES = [
  'birthday-festive',
  'birthday-pastel',
  'anniversary-royal',
  'anniversary-romantic',
  'default',
];

const ALLOWED_DECORATION_EFFECTS = [
  'confetti',
  'balloons',
  'hearts',
  'sparkles',
  'none',
];

const parseThemeConfig = (rawThemeConfig, existingConfig = {}) => {
  if (!rawThemeConfig) return existingConfig;

  let parsed = rawThemeConfig;
  if (typeof rawThemeConfig === 'string') {
    try {
      parsed = JSON.parse(rawThemeConfig);
    } catch {
      return existingConfig;
    }
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return existingConfig;
  }

  const sanitized = { ...existingConfig };

  if (
    parsed.themeStyle &&
    ALLOWED_THEME_STYLES.includes(String(parsed.themeStyle))
  ) {
    sanitized.themeStyle = String(parsed.themeStyle);
  }

  if (parsed.accentColor !== undefined) {
    const color = String(parsed.accentColor).trim();
    if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color)) {
      sanitized.accentColor = color;
    }
  }

  if (
    parsed.decorationEffect &&
    ALLOWED_DECORATION_EFFECTS.includes(String(parsed.decorationEffect))
  ) {
    sanitized.decorationEffect = String(parsed.decorationEffect);
  }

  if (parsed.headlineText !== undefined) {
    sanitized.headlineText = String(parsed.headlineText).trim().slice(0, 120);
  }

  if (parsed.milestoneDate !== undefined) {
    if (!parsed.milestoneDate) {
      sanitized.milestoneDate = null;
    } else {
      const mDate = new Date(parsed.milestoneDate);
      if (!Number.isNaN(mDate.getTime())) {
        sanitized.milestoneDate = mDate;
      }
    }
  }

  if (parsed.showMilestoneCounter !== undefined) {
    sanitized.showMilestoneCounter =
      parsed.showMilestoneCounter === true ||
      parsed.showMilestoneCounter === 'true';
  }

  return sanitized;
};

const getMediaCategory = (mimetype = '') => {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('audio/')) return 'audio';
  return 'none';
};

const getCloudinaryResourceType = (mediaType = '') => {
  if (mediaType === 'video' || mediaType === 'audio') {
    return 'video';
  }
  if (mediaType === 'image') {
    return 'image';
  }
  return 'auto';
};

const uploadBufferToCloudinary = (fileBuffer, mimetype) => {
  return new Promise((resolve, reject) => {
    const mediaType = getMediaCategory(mimetype);
    const resourceType = getCloudinaryResourceType(mediaType);

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'unboxwish/media',
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          mediaType,
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
};

const deleteFromCloudinary = async (publicId, mediaType) => {
  if (!publicId) return;
  const resourceType = getCloudinaryResourceType(mediaType);
  await cloudinary.uploader
    .destroy(publicId, { resource_type: resourceType })
    .catch(() => {});
};

// @route   POST /api/wishes
// @access  Private
const createWish = async (req, res) => {
  try {
    const {
      recipientName,
      recipientEmail,
      recipientPhone,
      occasion,
      textMessage,
      scheduledAt,
      themeConfig,
    } = req.body;

    if (!recipientName || !recipientEmail || !textMessage || !scheduledAt) {
      return res.status(400).json({
        success: false,
        message:
          'Recipient name, recipient email, message, and scheduled date/time are required',
      });
    }

    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid scheduledAt date format',
      });
    }

    if (parsedDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Scheduled time must be in the future',
      });
    }

    const rawPhone = recipientPhone ? String(recipientPhone).trim() : '';
    let normalizedPhone = '';
    if (rawPhone) {
      const checked = normalizePhoneNumber(rawPhone);
      if (!checked) {
        return res.status(400).json({
          success: false,
          message:
            'Please enter a valid WhatsApp phone number (e.g., 9876543210 or 919876543210)',
        });
      }
      normalizedPhone = checked;
    }

    let mediaUrl = '';
    let mediaPublicId = '';
    let mediaType = 'none';

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(
        req.file.buffer,
        req.file.mimetype
      );
      mediaUrl = uploaded.url;
      mediaPublicId = uploaded.publicId;
      mediaType = uploaded.mediaType;
    }

    const sanitizedThemeConfig = parseThemeConfig(themeConfig);

    const wish = await Wish.create({
      senderId: req.user._id,
      recipientName: String(recipientName).trim(),
      recipientEmail: String(recipientEmail).toLowerCase().trim(),
      recipientPhone: normalizedPhone,
      whatsappStatus: normalizedPhone ? 'pending' : 'not_applicable',
      occasion: occasion ? String(occasion).trim() : 'Special Occasion',
      textMessage: String(textMessage).trim(),
      mediaUrl,
      mediaPublicId,
      mediaType,
      themeConfig: sanitizedThemeConfig,
      scheduledAt: parsedDate,
      status: 'pending',
    });

    return res.status(201).json({
      success: true,
      message: 'Wish scheduled successfully',
      wish,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to create wish',
      error: error.message,
    });
  }
};

// @route   GET /api/wishes
// @access  Private
const getMyWishes = async (req, res) => {
  try {
    const wishes = await Wish.find({ senderId: req.user._id }).sort({
      scheduledAt: 1,
    });

    return res.status(200).json({
      success: true,
      count: wishes.length,
      wishes,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch wishes',
      error: error.message,
    });
  }
};

// @route   GET /api/wishes/:id
// @access  Private
const getWishById = async (req, res) => {
  try {
    const wish = await Wish.findById(req.params.id);

    if (!wish) {
      return res.status(404).json({
        success: false,
        message: 'Wish not found',
      });
    }

    if (wish.senderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this wish',
      });
    }

    return res.status(200).json({
      success: true,
      wish,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid wish ID',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch wish',
      error: error.message,
    });
  }
};

// @route   PUT /api/wishes/:id
// @access  Private (only while status is 'pending')
const updateWish = async (req, res) => {
  try {
    const wish = await Wish.findById(req.params.id);

    if (!wish) {
      return res.status(404).json({
        success: false,
        message: 'Wish not found',
      });
    }

    if (wish.senderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this wish',
      });
    }

    if (wish.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit a wish that has already been sent or opened',
      });
    }

    const {
      recipientName,
      recipientEmail,
      recipientPhone,
      occasion,
      textMessage,
      scheduledAt,
      themeConfig,
    } = req.body;

    if (scheduledAt) {
      const parsedDate = new Date(scheduledAt);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate <= new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Updated scheduled time must be a valid future date/time',
        });
      }
      wish.scheduledAt = parsedDate;
    }

    if (recipientName) wish.recipientName = String(recipientName).trim();
    if (recipientEmail) {
      wish.recipientEmail = String(recipientEmail).toLowerCase().trim();
    }
    if (recipientPhone !== undefined) {
      const rawPhone = String(recipientPhone).trim();
      if (!rawPhone) {
        wish.recipientPhone = '';
        wish.whatsappStatus = 'not_applicable';
      } else {
        const checked = normalizePhoneNumber(rawPhone);
        if (!checked) {
          return res.status(400).json({
            success: false,
            message:
              'Please enter a valid WhatsApp phone number (e.g., 9876543210 or 919876543210)',
          });
        }
        wish.recipientPhone = checked;
        if (wish.whatsappStatus === 'not_applicable') {
          wish.whatsappStatus = 'pending';
        }
      }
    }
    if (occasion) wish.occasion = String(occasion).trim();
    if (textMessage) wish.textMessage = String(textMessage).trim();

    if (themeConfig !== undefined) {
      const currentTheme = wish.themeConfig
        ? wish.themeConfig.toObject()
        : {};
      wish.themeConfig = parseThemeConfig(themeConfig, currentTheme);
    }

    if (req.file) {
      await deleteFromCloudinary(wish.mediaPublicId, wish.mediaType);

      const uploaded = await uploadBufferToCloudinary(
        req.file.buffer,
        req.file.mimetype
      );
      wish.mediaUrl = uploaded.url;
      wish.mediaPublicId = uploaded.publicId;
      wish.mediaType = uploaded.mediaType;
    }

    const updated = await wish.save();

    return res.status(200).json({
      success: true,
      message: 'Wish updated successfully',
      wish: updated,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid wish ID',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to update wish',
      error: error.message,
    });
  }
};

// @route   DELETE /api/wishes/:id
// @access  Private
const deleteWish = async (req, res) => {
  try {
    const wish = await Wish.findById(req.params.id);

    if (!wish) {
      return res.status(404).json({
        success: false,
        message: 'Wish not found',
      });
    }

    if (wish.senderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this wish',
      });
    }

    await deleteFromCloudinary(wish.mediaPublicId, wish.mediaType);
    await wish.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Wish deleted successfully',
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid wish ID',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to delete wish',
      error: error.message,
    });
  }
};

// @route   GET /api/wishes/surprise/:slug
// @access  Public (recipient surprise view)
const getSurpriseBySlug = async (req, res) => {
  try {
    const wish = await Wish.findOne({ uniqueSlug: req.params.slug }).populate(
      'senderId',
      'name'
    );

    if (!wish) {
      return res.status(404).json({
        success: false,
        message: 'Surprise link not found',
      });
    }

    const now = new Date();
    const isUnlocked = now >= new Date(wish.scheduledAt);

    if (!isUnlocked) {
      return res.status(200).json({
        success: true,
        unlocked: false,
        surprise: {
          recipientName: wish.recipientName,
          occasion: wish.occasion,
          senderName: wish.senderId?.name || 'Someone special',
          scheduledAt: wish.scheduledAt,
          themeConfig: wish.themeConfig || {},
        },
      });
    }

    if (wish.status === 'sent' || wish.status === 'pending') {
      wish.status = 'opened';
      wish.openedAt = now;
      await wish.save();
    }

    return res.status(200).json({
      success: true,
      unlocked: true,
      surprise: {
        recipientName: wish.recipientName,
        occasion: wish.occasion,
        senderName: wish.senderId?.name || 'Someone special',
        textMessage: wish.textMessage,
        mediaUrl: wish.mediaUrl,
        mediaType: wish.mediaType,
        themeConfig: wish.themeConfig || {},
        scheduledAt: wish.scheduledAt,
        openedAt: wish.openedAt,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load surprise',
      error: error.message,
    });
  }
};

module.exports = {
  createWish,
  getMyWishes,
  getWishById,
  updateWish,
  deleteWish,
  getSurpriseBySlug,
};