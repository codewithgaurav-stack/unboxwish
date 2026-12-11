const cron = require('node-cron');
const Wish = require('../models/Wish');
const { sendWishNotification } = require('../utils/sendNotification');
const { sendWishWhatsApp } = require('../utils/whatsappService');

const MAX_RETRIES = 3;
let isRunning = false;

const buildSurpriseUrl = (uniqueSlug) => {
  const baseUrl = (
    process.env.CLIENT_URL ||
    process.env.FRONTEND_URL ||
    'http://localhost:5173'
  ).replace(/\/+$/, '');

  return `${baseUrl}/surprise/${uniqueSlug}`;
};

const processDueWishes = async () => {
  if (isRunning) return;
  isRunning = true;

  try {
    const now = new Date();

    const dueWishes = await Wish.find({
      status: 'pending',
      scheduledAt: { $lte: now },
    }).populate('senderId', 'name');

    for (const wish of dueWishes) {
      try {
        // Race condition se bachne ke liye atomic lock
        const lockedWish = await Wish.findOneAndUpdate(
          { _id: wish._id, status: 'pending' },
          { $set: { status: 'sent' } },
          { new: true }
        );

        if (!lockedWish) continue;

        const senderName = wish.senderId?.name || 'Someone Special';
        const surpriseUrl = buildSurpriseUrl(lockedWish.uniqueSlug);

        await sendWishNotification(lockedWish, senderName, surpriseUrl);
        await Wish.findByIdAndUpdate(lockedWish._id, {
          $set: { sentAt: new Date() },
        });

        console.log(
          `Wish sent to ${lockedWish.recipientEmail} (slug: ${lockedWish.uniqueSlug})`
        );

        // WhatsApp notification if recipientPhone is provided
        if (lockedWish.recipientPhone && lockedWish.recipientPhone.trim()) {
          try {
            const waResult = await sendWishWhatsApp({
              wish: {
                ...lockedWish.toObject(),
                senderName,
              },
              surpriseUrl,
            });

            if (waResult.sent) {
              await Wish.findByIdAndUpdate(lockedWish._id, {
                $set: {
                  whatsappStatus: 'sent',
                  whatsappSentAt: new Date(),
                  whatsappMessageId: waResult.messageId || '',
                  whatsappError: '',
                },
              });
            } else if (waResult.skipped) {
              await Wish.findByIdAndUpdate(lockedWish._id, {
                $set: {
                  whatsappStatus: 'skipped',
                  whatsappError: waResult.reason || 'Skipped',
                },
              });
            } else {
              await Wish.findByIdAndUpdate(lockedWish._id, {
                $set: {
                  whatsappStatus: 'failed',
                  whatsappError: waResult.reason || 'WhatsApp delivery failed',
                },
              });
            }
          } catch (waErr) {
            console.error(
              `WhatsApp step error for wish ${lockedWish._id}:`,
              waErr.message
            );
            await Wish.findByIdAndUpdate(lockedWish._id, {
              $set: {
                whatsappStatus: 'failed',
                whatsappError: waErr.message || 'WhatsApp delivery failed',
              },
            });
          }
        }
      } catch (notifyError) {
        const nextRetryCount = (wish.retryCount || 0) + 1;
        const shouldFail = nextRetryCount >= MAX_RETRIES;

        console.error(
          `Failed to send wish ${wish._id} (attempt ${nextRetryCount}/${MAX_RETRIES}):`,
          notifyError.message
        );

        await Wish.findByIdAndUpdate(wish._id, {
          $set: {
            retryCount: nextRetryCount,
            status: shouldFail ? 'failed' : 'pending',
          },
        });
      }
    }
  } catch (error) {
    console.error('Scheduler error:', error.message);
  } finally {
    isRunning = false;
  }
};

const startWishScheduler = () => {
  // Har minute (0th second par) run karega
  cron.schedule('* * * * *', processDueWishes);
  console.log('Wish scheduler initialized (runs every minute)');
};

module.exports = startWishScheduler;