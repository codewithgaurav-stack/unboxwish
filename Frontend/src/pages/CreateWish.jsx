import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import AudioRecorder from '../components/AudioRecorder';
import VideoRecorder from '../components/VideoRecorder';
import WishCustomizer from '../components/WishCustomizer';

const getDefaultDateTimeLocal = () => {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(
    tomorrow.getDate()
  )}T${pad(tomorrow.getHours())}:${pad(tomorrow.getMinutes())}`;
};

const getDefaultThemeForOccasion = (occasionText = '') => {
  const lower = occasionText.toLowerCase();

  if (lower.includes('anniversary')) {
    return {
      themeStyle: 'anniversary-romantic',
      accentColor: '#be123c',
      decorationEffect: 'hearts',
      headlineText: '',
      milestoneDate: '',
      showMilestoneCounter: true,
    };
  }

  if (lower.includes('birthday') || lower.includes('bday')) {
    return {
      themeStyle: 'birthday-festive',
      accentColor: '#7c3aed',
      decorationEffect: 'confetti',
      headlineText: '',
      milestoneDate: '',
      showMilestoneCounter: false,
    };
  }

  return {
    themeStyle: 'default',
    accentColor: '#6d28d9',
    decorationEffect: 'confetti',
    headlineText: '',
    milestoneDate: '',
    showMilestoneCounter: false,
  };
};

const isValidWhatsAppInput = (rawPhone, defaultCountryCode = '91') => {
  const trimmed = String(rawPhone || '').trim();
  if (!trimmed) return true; // Optional field

  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return false;

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (digits.length === 10 && defaultCountryCode) {
    digits = `${defaultCountryCode}${digits}`;
  }

  return /^[1-9]\d{7,14}$/.test(digits);
};

const CreateWish = () => {
  const navigate = useNavigate();

  const [wishType, setWishType] = useState('text'); // 'text' | 'audio' | 'video'
  const [occasion, setOccasion] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [textMessage, setTextMessage] = useState('');
  const [scheduledAt, setScheduledAt] = useState(getDefaultDateTimeLocal);
  const [mediaFile, setMediaFile] = useState(null);
  const [themeConfig, setThemeConfig] = useState(() =>
    getDefaultThemeForOccasion('')
  );

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleTypeChange = (type) => {
    setWishType(type);
    setMediaFile(null);
  };

  const handleOccasionChange = (value) => {
    setOccasion(value);
    setThemeConfig((prev) => ({
      ...getDefaultThemeForOccasion(value),
      headlineText: prev.headlineText,
      milestoneDate: prev.milestoneDate,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsedSchedule = new Date(scheduledAt);
    if (Number.isNaN(parsedSchedule.getTime()) || parsedSchedule <= new Date()) {
      setError('Please select a valid future unlock date and time.');
      return;
    }

    if (!isValidWhatsAppInput(recipientPhone)) {
      setError(
        'Please enter a valid WhatsApp number (e.g., 9876543210 or 919876543210) or leave it blank.'
      );
      return;
    }

    if ((wishType === 'audio' || wishType === 'video') && !mediaFile) {
      setError(`Please record or upload a ${wishType} file before scheduling.`);
      return;
    }

    const finalMessage =
      textMessage.trim() ||
      (wishType === 'audio'
        ? 'Sent you a special voice wish!'
        : wishType === 'video'
        ? 'Sent you a special video wish!'
        : '');

    if (!finalMessage) {
      setError('Please enter your wish message.');
      return;
    }

    setSubmitting(true);

    try {
      const normalizedTheme = {
        ...themeConfig,
        milestoneDate: themeConfig.milestoneDate || null,
      };

      const formData = new FormData();
      formData.append('recipientName', recipientName.trim());
      formData.append('recipientEmail', recipientEmail.trim());
      formData.append('recipientPhone', recipientPhone.trim());
      formData.append('occasion', occasion.trim() || 'Special Occasion');
      formData.append('textMessage', finalMessage);
      formData.append('scheduledAt', parsedSchedule.toISOString());
      formData.append('themeConfig', JSON.stringify(normalizedTheme));

      if (mediaFile) {
        formData.append('media', mediaFile);
      }

      await api.post('/wishes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      navigate('/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to schedule wish. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-xs space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Schedule a Surprise Wish
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Set the recipient, customize the occasion vibe, and lock the exact
            delivery time
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Occasion / Wish Title
            </label>
            <input
              type="text"
              value={occasion}
              onChange={(e) => handleOccasionChange(e.target.value)}
              placeholder="Birthday or Anniversary (e.g., Happy Birthday / 2nd Anniversary)"
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {['Birthday', 'Anniversary'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleOccasionChange(preset)}
                  className="text-xs px-3 py-1 rounded-full border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 transition cursor-pointer"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipient Name
              </label>
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Friend's Name"
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipient Email
              </label>
              <input
                type="email"
                required
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="recipient@example.com"
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Recipient WhatsApp Number (Optional)
            </label>
            <input
              type="tel"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              placeholder="919876543210"
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <p className="text-xs text-gray-400 mt-1">
              Include country code (e.g., 919876543210) to also send the surprise link on WhatsApp
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Unlock Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <WishCustomizer
            occasion={occasion}
            themeConfig={themeConfig}
            onChange={setThemeConfig}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Wish Format
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'text', label: '📝 Text' },
                { id: 'audio', label: '🎙️ Audio' },
                { id: 'video', label: '🎥 Video' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTypeChange(tab.id)}
                  className={`py-2.5 px-4 rounded-xl text-sm font-medium border transition cursor-pointer ${
                    wishType === tab.id
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {wishType === 'audio' && (
            <AudioRecorder onMediaReady={(file) => setMediaFile(file)} />
          )}

          {wishType === 'video' && (
            <VideoRecorder onMediaReady={(file) => setMediaFile(file)} />
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {wishType === 'text'
                ? 'Your Wish Message'
                : 'Optional Caption / Note'}
            </label>
            <textarea
              rows={4}
              required={wishType === 'text'}
              value={textMessage}
              onChange={(e) => setTextMessage(e.target.value)}
              placeholder="Write something memorable for them to unbox..."
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white py-3 rounded-xl font-medium text-sm shadow-xs transition cursor-pointer"
          >
            {submitting ? 'Scheduling Wish...' : 'Lock & Schedule Wish'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateWish;