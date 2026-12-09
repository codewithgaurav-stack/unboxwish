import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import CountdownTimer from '../components/CountdownTimer';
import ConfettiEffect from '../components/ConfettiEffect';
import DecorationOverlay from '../components/DecorationOverlay';
import BirthdaySurpriseView from '../components/BirthdaySurpriseView';
import AnniversarySurpriseView from '../components/AnniversarySurpriseView';

const SurprisePage = () => {
  const { slug } = useParams();

  const [wish, setWish] = useState(null);
  const [locked, setLocked] = useState(false);
  const [unlockAt, setUnlockAt] = useState(null);
  const [celebrate, setCelebrate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const triggerCelebration = useCallback(() => {
    setCelebrate(false);
    setTimeout(() => {
      setCelebrate(true);
    }, 50);
  }, []);

  const loadSurprise = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data } = await api.get(
        `/wishes/surprise/${encodeURIComponent(slug)}`
      );

      const wishData =
        data.surprise ||
        data.wish ||
        (data.scheduledAt || data.textMessage ? data : null);

      const targetTime =
        data.unlockAt ||
        wishData?.scheduledAt ||
        wishData?.unlockAt ||
        wishData?.scheduledDate ||
        wishData?.deliverAt;

      const explicitLock =
        typeof data.unlocked === 'boolean'
          ? !data.unlocked
          : typeof data.isLocked === 'boolean'
          ? data.isLocked
          : typeof data.locked === 'boolean'
          ? data.locked
          : null;

      const isStillLocked =
        explicitLock !== null
          ? explicitLock
          : Boolean(targetTime && new Date(targetTime).getTime() > Date.now());

      setWish(wishData);
      setUnlockAt(targetTime || null);
      setLocked(Boolean(isStillLocked));

      if (!isStillLocked) {
        triggerCelebration();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'This surprise wish could not be found or is unavailable.'
      );
    } finally {
      setLoading(false);
    }
  }, [slug, triggerCelebration]);

  useEffect(() => {
    loadSurprise();
  }, [loadSurprise]);

  const handleCountdownComplete = useCallback(() => {
    setLocked(false);
    loadSurprise();
  }, [loadSurprise]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-73px)] flex items-center justify-center bg-purple-50/40 px-4">
        <p className="text-gray-600 font-medium">Unwrapping your surprise...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-73px)] flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-8 text-center space-y-2">
          <h1 className="text-xl font-bold text-red-700">
            Surprise Unavailable
          </h1>
          <p className="text-sm text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  const occasionText = String(wish?.occasion || '');
  const lowerOccasion = occasionText.toLowerCase();
  const isBirthday =
    lowerOccasion.includes('birthday') || lowerOccasion.includes('bday');
  const isAnniversary = lowerOccasion.includes('anniversary');

  const themeConfig = wish?.themeConfig || {};
  const accentColor = themeConfig.accentColor || '#6d28d9';
  const decorationEffect =
    themeConfig.decorationEffect ||
    (isAnniversary ? 'hearts' : isBirthday ? 'confetti' : 'confetti');

  const headingText =
    themeConfig.headlineText?.trim() ||
    wish?.occasion ||
    wish?.title ||
    (locked ? 'A Special Surprise Is Waiting!' : 'Happy Surprise!');

  const messageText = wish?.textMessage || wish?.message || '';
  const mediaUrl =
    wish?.mediaUrl || wish?.audioUrl || wish?.videoUrl || wish?.fileUrl || '';
  const mediaType =
    wish?.mediaType ||
    wish?.wishType ||
    wish?.type ||
    (wish?.videoUrl ? 'video' : wish?.audioUrl ? 'audio' : 'image');

  const normalizedWish = {
    ...wish,
    occasion: occasionText || 'Special Occasion',
    textMessage: messageText,
    mediaUrl,
    mediaType,
    themeConfig,
  };

  return (
    <div className="relative min-h-[calc(100vh-73px)] bg-gradient-to-b from-purple-50 via-white to-purple-50/30 py-12 px-4">
      <ConfettiEffect trigger={celebrate} />

      {!locked && (
        <DecorationOverlay
          effect={decorationEffect}
          accentColor={accentColor}
          active={!locked}
        />
      )}

      <div className="relative z-10 max-w-2xl mx-auto">
        {locked && unlockAt ? (
          <div className="bg-white border border-purple-100 rounded-3xl p-8 sm:p-10 shadow-sm text-center space-y-6">
            <span className="inline-block bg-amber-100 text-amber-800 text-xs font-semibold px-3.5 py-1 rounded-full uppercase tracking-wider">
              Time Capsule Locked
            </span>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {headingText}
            </h1>

            {wish?.recipientName && (
              <p className="text-sm text-gray-500">
                For{' '}
                <span className="font-semibold text-gray-800">
                  {wish.recipientName}
                </span>
              </p>
            )}

            <p className="text-sm sm:text-base text-gray-600">
              This wish unlocks on{' '}
              <span className="font-semibold text-purple-700">
                {new Date(unlockAt).toLocaleString()}
              </span>
              . Stay on this page—it will open automatically!
            </p>

            <CountdownTimer
              targetDate={unlockAt}
              onComplete={handleCountdownComplete}
            />
          </div>
        ) : isBirthday ? (
          <BirthdaySurpriseView surprise={normalizedWish} />
        ) : isAnniversary ? (
          <AnniversarySurpriseView surprise={normalizedWish} />
        ) : (
          <div className="bg-white border border-purple-100 rounded-3xl p-8 sm:p-10 shadow-sm text-center space-y-6">
            <span
              style={{
                backgroundColor: `${accentColor}18`,
                color: accentColor,
              }}
              className="inline-block text-xs font-semibold px-3.5 py-1 rounded-full uppercase tracking-wider"
            >
              Surprise Unlocked 🎉
            </span>

            <h1
              style={{ color: accentColor }}
              className="text-2xl sm:text-4xl font-extrabold"
            >
              {headingText}
            </h1>

            {wish?.recipientName && (
              <p className="text-sm text-gray-500">
                For{' '}
                <span className="font-semibold text-gray-800">
                  {wish.recipientName}
                </span>
              </p>
            )}

            {mediaType === 'image' && mediaUrl && (
              <div className="rounded-2xl overflow-hidden border border-gray-100 shadow-xs">
                <img
                  src={mediaUrl}
                  alt={headingText}
                  className="w-full max-h-[420px] object-cover mx-auto"
                />
              </div>
            )}

            {mediaType === 'audio' && mediaUrl && (
              <div className="bg-purple-50 border border-purple-200 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-purple-700 mb-3">
                  Voice Note Capsule
                </p>
                <audio controls src={mediaUrl} className="w-full" />
              </div>
            )}

            {mediaType === 'video' && mediaUrl && (
              <div className="bg-black rounded-2xl overflow-hidden shadow-xs">
                <video
                  controls
                  src={mediaUrl}
                  className="w-full max-h-[420px] mx-auto"
                />
              </div>
            )}

            {messageText && (
              <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-6 text-left">
                <p className="text-gray-800 whitespace-pre-line leading-relaxed text-base">
                  {messageText}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SurprisePage;