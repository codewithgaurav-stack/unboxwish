import { useState } from 'react';

const formatMilestoneText = (milestoneDate) => {
  if (!milestoneDate) return '';
  const start = new Date(milestoneDate);
  if (Number.isNaN(start.getTime())) return '';

  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - start.getTime());
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const years = Math.floor(totalDays / 365.25);
  const remainingDays = totalDays - Math.floor(years * 365.25);

  if (years > 0) {
    return `${years} ${years === 1 ? 'Year' : 'Years'}${
      remainingDays > 0 ? `, ${remainingDays} Days` : ''
    } Together (${totalDays.toLocaleString()} days)`;
  }

  return `${totalDays.toLocaleString()} ${totalDays === 1 ? 'Day' : 'Days'} Together`;
};

const AnniversarySurpriseView = ({ surprise = {} }) => {
  const [letterOpened, setLetterOpened] = useState(false);

  const {
    recipientName = 'My Love',
    occasion = 'Happy Anniversary',
    senderName = 'Someone special',
    textMessage = '',
    mediaUrl = '',
    mediaType = 'none',
    themeConfig = {},
  } = surprise;

  const {
    themeStyle = 'anniversary-romantic',
    accentColor = '#be123c',
    headlineText = '',
    milestoneDate = null,
    showMilestoneCounter = false,
  } = themeConfig || {};

  const isRoyal = themeStyle === 'anniversary-royal';
  const milestoneSummary = showMilestoneCounter
    ? formatMilestoneText(milestoneDate)
    : '';

  const containerStyle = isRoyal
    ? {
        background:
          'linear-gradient(135deg, #fffbeb 0%, #fef3c7 50%, #fff1f2 100%)',
        borderColor: '#fde68a',
      }
    : {
        background:
          'linear-gradient(135deg, #fff1f2 0%, #fdf2f8 50%, #faf5ff 100%)',
        borderColor: '#fecdd3',
      };

  const titleText =
    headlineText?.trim() || `💖 Happy Anniversary, ${recipientName}!`;

  return (
    <div
      style={containerStyle}
      className="relative border rounded-3xl p-6 sm:p-10 shadow-lg transition-all duration-300"
    >
      {/* Header Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <span
          style={{
            backgroundColor: `${accentColor}15`,
            color: accentColor,
            borderColor: `${accentColor}40`,
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold border"
        >
          {isRoyal ? '👑' : '💍'} {occasion || 'Anniversary Surprise'}
        </span>

        <span className="text-xs font-medium text-gray-600">
          With love from <strong className="text-gray-900">{senderName}</strong>
        </span>
      </div>

      {/* Main Heading & Milestone Counter */}
      <div className="text-center space-y-3 mb-8">
        <h1
          style={{ color: accentColor }}
          className="text-3xl sm:text-4xl font-extrabold tracking-tight"
        >
          {titleText}
        </h1>

        {milestoneSummary && (
          <div className="inline-block bg-white/90 border border-rose-200 text-rose-800 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold shadow-2xs">
            ✨ {milestoneSummary}
          </div>
        )}
      </div>

      {/* Love Letter Reveal Stage */}
      {!letterOpened ? (
        <div className="flex flex-col items-center justify-center py-8 space-y-4">
          <button
            type="button"
            onClick={() => setLetterOpened(true)}
            style={{ backgroundColor: accentColor }}
            className="group flex flex-col items-center justify-center w-40 h-32 rounded-3xl text-white shadow-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <span className="text-5xl group-hover:scale-110 transition-transform">
              💌
            </span>
            <span className="text-xs font-semibold mt-1.5 tracking-wide">
              Open Love Note
            </span>
          </button>
          <p className="text-xs text-gray-600">
            Tap the envelope to read your anniversary message
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Media Rendering */}
          {mediaUrl && mediaType === 'image' && (
            <div className="rounded-2xl overflow-hidden border border-white/80 shadow-sm bg-white">
              <img
                src={mediaUrl}
                alt={`Anniversary surprise for ${recipientName}`}
                className="w-full max-h-96 object-cover mx-auto"
              />
            </div>
          )}

          {mediaUrl && mediaType === 'video' && (
            <div className="rounded-2xl overflow-hidden border border-white/80 shadow-sm bg-black">
              <video
                src={mediaUrl}
                controls
                className="w-full max-h-96 mx-auto"
              />
            </div>
          )}

          {mediaUrl && mediaType === 'audio' && (
            <div className="bg-white/90 border border-rose-200 rounded-2xl p-4 shadow-2xs">
              <p className="text-xs font-semibold text-rose-700 mb-2">
                🎙️ Voice Note from {senderName}
              </p>
              <audio src={mediaUrl} controls className="w-full" />
            </div>
          )}

          {/* Message Box */}
          {textMessage && (
            <div className="bg-white/90 border border-rose-100 rounded-2xl p-6 shadow-2xs">
              <p className="text-gray-800 text-base sm:text-lg leading-relaxed whitespace-pre-line italic">
                &ldquo;{textMessage}&rdquo;
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-xs text-gray-600">
            <span>🌹 Here&apos;s to many more memories together</span>
            <button
              type="button"
              onClick={() => setLetterOpened(false)}
              style={{ color: accentColor }}
              className="font-semibold hover:underline cursor-pointer"
            >
              Fold Envelope
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnniversarySurpriseView;