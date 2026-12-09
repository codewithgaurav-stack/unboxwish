const cron = require('node-cron');
const Wish = require('../models/Wish');
const { sendWishNotification } = require('../utils/sendNotification');

const MAX_RETRIES = 3;
let isRunning = false;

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

        await sendWishNotification(lockedWish, wish.senderId?.name);
        console.log(
          `Wish sent to ${lockedWish.recipientEmail} (slug: ${lockedWish.uniqueSlug})`
        );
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