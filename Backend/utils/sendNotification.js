const nodemailer = require('nodemailer');

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

let cachedTransporter = null;

const getTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('EMAIL_USER and EMAIL_PASS must be configured in .env');
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  return cachedTransporter;
};

const getBaseFrontendUrl = () => {
  return (
    process.env.CLIENT_URL ||
    process.env.FRONTEND_URL ||
    'http://localhost:5173'
  ).replace(/\/+$/, '');
};

const sendWishNotification = async (wish, senderName, surpriseUrlOverride = '') => {
  if (!wish?.recipientEmail) {
    throw new Error('Recipient email is missing on wish');
  }

  const surpriseLink =
    surpriseUrlOverride ||
    `${getBaseFrontendUrl()}/surprise/${encodeURIComponent(wish.uniqueSlug)}`;

  const safeRecipientName = escapeHtml(wish.recipientName || 'Friend');
  const safeSenderName = escapeHtml(senderName || 'Someone special');
  const safeOccasion = escapeHtml(wish.occasion || 'Special Occasion');
  const safeLink = escapeHtml(surpriseLink);

  const transporter = getTransporter();

  const mailOptions = {
    from: `"UnboxWish" <${process.env.EMAIL_USER}>`,
    to: wish.recipientEmail,
    subject: `🎁 A Special ${safeOccasion} Surprise Is Waiting for You!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #eee; border-radius: 12px;">
        <h2 style="color: #6d28d9; margin-top: 0;">You Have a Surprise! 🎉</h2>
        <p>Hi <strong>${safeRecipientName}</strong>,</p>
        <p><strong>${safeSenderName}</strong> scheduled a <strong>${safeOccasion}</strong> surprise just for you, and the moment has finally arrived.</p>
        <p style="margin: 24px 0; text-align: center;">
          <a href="${safeLink}" style="background-color: #6d28d9; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Open Your Surprise
          </a>
        </p>
        <p style="font-size: 13px; color: #666;">Or copy and paste this link in your browser:<br/>
          <a href="${safeLink}" style="color: #6d28d9;">${safeLink}</a>
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);

  return { surpriseLink };
};

const sendOtpEmail = async (toEmail, otp, purposeLabel = 'Verification') => {
  const safePurpose = escapeHtml(purposeLabel);
  const safeOtp = escapeHtml(otp);

  const transporter = getTransporter();

  const mailOptions = {
    from: `"UnboxWish" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `🔐 Your UnboxWish ${safePurpose} OTP Code`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #eee; border-radius: 12px;">
        <h2 style="color: #6d28d9; margin-top: 0;">UnboxWish OTP Verification</h2>
        <p>Use the 6-digit one-time password below to complete your <strong>${safePurpose}</strong>:</p>
        <div style="margin: 24px 0; padding: 14px 20px; background-color: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 10px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #5b21b6;">
          ${safeOtp}
        </div>
        <p style="font-size: 13px; color: #666;">This OTP is valid for <strong>10 minutes</strong>. If you didn&apos;t request this, you can safely ignore this email.</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = {
  sendWishNotification,
  sendOtpEmail,
};