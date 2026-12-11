const mongoose = require('mongoose');
const crypto = require('crypto');

const themeConfigSchema = new mongoose.Schema(
  {
    themeStyle: {
      type: String,
      enum: [
        'birthday-festive',
        'birthday-pastel',
        'anniversary-royal',
        'anniversary-romantic',
        'default',
      ],
      default: 'default',
    },
    accentColor: {
      type: String,
      default: '#6d28d9',
      trim: true,
    },
    decorationEffect: {
      type: String,
      enum: ['confetti', 'balloons', 'hearts', 'sparkles', 'none'],
      default: 'confetti',
    },
    headlineText: {
      type: String,
      default: '',
      trim: true,
    },
    milestoneDate: {
      type: Date,
      default: null,
    },
    showMilestoneCounter: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const wishSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
    },
    recipientEmail: {
      type: String,
      required: [true, 'Recipient email is required'],
      lowercase: true,
      trim: true,
    },
    recipientPhone: {
      type: String,
      default: '',
      trim: true,
    },
    occasion: {
      type: String,
      default: 'Special Occasion',
      trim: true,
    },
    textMessage: {
      type: String,
      required: [true, 'Wish message is required'],
      trim: true,
    },
    mediaUrl: {
      type: String,
      default: '',
    },
    mediaPublicId: {
      type: String,
      default: '',
    },
    mediaType: {
      type: String,
      enum: ['none', 'image', 'audio', 'video'],
      default: 'none',
    },
    themeConfig: {
      type: themeConfigSchema,
      default: () => ({}),
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Schedule date and time is required'],
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'opened', 'failed'],
      default: 'pending',
    },
    whatsappStatus: {
      type: String,
      enum: ['not_applicable', 'pending', 'sent', 'failed', 'skipped'],
      default: 'not_applicable',
    },
    whatsappSentAt: {
      type: Date,
      default: null,
    },
    whatsappError: {
      type: String,
      default: '',
      trim: true,
    },
    whatsappMessageId: {
      type: String,
      default: '',
      trim: true,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    openedAt: {
      type: Date,
      default: null,
    },
    uniqueSlug: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(12).toString('hex'),
    },
  },
  { timestamps: true }
);

// Scheduler ko fast query karne ke liye index
wishSchema.index({ status: 1, scheduledAt: 1 });

module.exports = mongoose.model('Wish', wishSchema);