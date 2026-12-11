const GRAPH_API_VERSION = process.env.WHATSAPP_API_VERSION || 'v21.0';

/**
 * Normalizes phone numbers into WhatsApp Cloud API format (digits only, no '+').
 * For 10-digit Indian numbers, prepends '91'.
 * Returns null if the number is invalid or missing.
 */
const normalizePhoneNumber = (rawPhone, defaultCountryCode = '91') => {
  if (!rawPhone) return null;

  let digits = String(rawPhone).replace(/\D/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (digits.length === 10 && defaultCountryCode) {
    digits = `${defaultCountryCode}${digits}`;
  }

  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return null;
  }

  return digits;
};

const getWhatsAppConfig = () => {
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim() || '';
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || 'en_US';
  const mode = (process.env.WHATSAPP_MESSAGE_MODE || 'template').toLowerCase();

  return {
    token,
    phoneNumberId,
    templateName,
    templateLang,
    mode,
  };
};

const buildPayload = ({ to, wish, surpriseUrl, config }) => {
  const recipientName = wish?.recipientName?.trim() || 'Friend';
  const occasion = wish?.occasion?.trim() || 'Special Occasion';
  const senderName = wish?.senderName?.trim() || 'Someone Special';

  if (config.mode === 'text' || !config.templateName) {
    const bodyText = [
      '🎁 *UnboxWish Surprise!*',
      `Hi ${recipientName}, ${senderName} scheduled a *${occasion}* wish for you.`,
      surpriseUrl ? `Open your surprise here: ${surpriseUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    return {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: {
        preview_url: Boolean(surpriseUrl),
        body: bodyText,
      },
    };
  }

  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: config.templateName,
      language: {
        code: config.templateLang,
      },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: recipientName },
            { type: 'text', text: occasion },
            { type: 'text', text: surpriseUrl || 'https://unboxwish.app' },
          ],
        },
      ],
    },
  };
};

const sendWishWhatsApp = async ({ wish, surpriseUrl }) => {
  const config = getWhatsAppConfig();

  if (!config.token || !config.phoneNumberId) {
    console.warn(
      '[WhatsApp Skipped] Missing WHATSAPP_TOKEN or WHATSAPP_PHONE_NUMBER_ID in environment.'
    );
    return {
      sent: false,
      skipped: true,
      reason: 'WhatsApp credentials not configured',
    };
  }

  const normalizedPhone = normalizePhoneNumber(wish?.recipientPhone);
  if (!normalizedPhone) {
    console.warn(
      `[WhatsApp Skipped] Invalid or missing recipientPhone for wish ${wish?._id || 'unknown'}: "${wish?.recipientPhone || ''}"`
    );
    return {
      sent: false,
      skipped: true,
      reason: 'Invalid or missing recipient phone number',
    };
  }

  if (config.mode !== 'text' && !config.templateName) {
    console.warn(
      '[WhatsApp Skipped] WHATSAPP_TEMPLATE_NAME is missing while WHATSAPP_MESSAGE_MODE is not set to "text".'
    );
    return {
      sent: false,
      skipped: true,
      reason: 'WhatsApp template name not configured',
    };
  }

  const endpoint = `https://graph.facebook.com/${GRAPH_API_VERSION}/${config.phoneNumberId}/messages`;
  const payload = buildPayload({
    to: normalizedPhone,
    wish,
    surpriseUrl,
    config,
  });

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiError = data?.error || {};
      const reason =
        apiError.message || `WhatsApp API failed with status ${response.status}`;

      console.error('[WhatsApp Notification Error]', {
        wishId: wish?._id,
        to: normalizedPhone,
        status: response.status,
        code: apiError.code,
        subcode: apiError.error_subcode,
        message: apiError.message,
      });

      return {
        sent: false,
        skipped: false,
        to: normalizedPhone,
        code: apiError.code,
        reason,
      };
    }

    const messageId = data?.messages?.[0]?.id || null;
    console.log(
      `[WhatsApp Sent] To ${normalizedPhone} (wish: ${wish?._id || 'n/a'}, msgId: ${messageId})`
    );

    return {
      sent: true,
      skipped: false,
      to: normalizedPhone,
      messageId,
    };
  } catch (err) {
    console.error('[WhatsApp Network/Runtime Error]', {
      wishId: wish?._id,
      to: normalizedPhone,
      error: err.message,
    });

    return {
      sent: false,
      skipped: false,
      to: normalizedPhone,
      reason: err.message || 'Network error calling WhatsApp API',
    };
  }
};

module.exports = {
  normalizePhoneNumber,
  sendWishWhatsApp,
};