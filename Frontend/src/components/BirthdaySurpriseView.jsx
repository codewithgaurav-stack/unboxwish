import { useState } from 'react';

const BirthdaySurpriseView = ({ surprise = {} }) => {
  const [unboxed, setUnboxed] = useState(false);

  const {
    recipientName = 'Friend',
    occasion = 'Happy Birthday',
    senderName = 'Someone special',
    textMessage = '',
    mediaUrl = '',
    mediaType = 'none',
    themeConfig = {},
  } = surprise;

  const {
    themeStyle = 'birthday-festive',
    accentColor = '#7c3aed',
    headlineText = '',
  } = themeConfig || {};

  const isPastel = themeStyle === 'birthday-pastel';

  const containerStyle = isPastel
    ? {
        background: 'linear-gradient(135deg, #fdf2f8 0%, #f5f3ff 50%, #fefce8 100%)',
        borderColor: '#fbcfe8',
      }
    : {
        background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fff7ed 100%)',
        borderColor: '#e9d5ff',
      };

  const titleText =
    headlineText?.trim() || `🎉 Happy Birthday, ${recipientName}!`;

  return (
    <div
      style={containerStyle}
      className="relative border rounded-3xl p-6 sm:p-10 shadow-lg transition-all duration-300"
    >
      {/* Top Birthday Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <span
          style={{
            backgroundColor: `${accentColor}18`,
            color: accentColor,
            borderColor: `${accentColor}40`,
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold border"
        >
          🎂 {occasion || 'Birthday Surprise'}
        </span>

        <span className="text-xs font-medium text-gray-500">
          From <strong className="text-gray-800">{senderName}</strong>
        </span>
      </div>

      {/* Main Heading */}
      <div className="text-center space-y-2 mb-8">
        <h1
          style={{ color: accentColor }}
          className="text-3xl sm:text-4xl font-extrabold tracking-tight"
        >
          {titleText}
        </h1>
        <p className="text-sm text-gray-600">
          Special wish crafted for <strong>{recipientName}</strong>
        </p>
      </div>

      {/* Optional Gift Unbox Stage */}
      {!unboxed ? (
        <div className="flex flex-col items-center justify-center py-8 space-y-4">
          <button
            type="button"
            onClick={() => setUnboxed(true)}
            style={{ backgroundColor: accentColor }}
            className="group relative flex flex-col items-center justify-center w-36 h-36 rounded-3xl text-white shadow-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <span className="text-5xl group-hover:scale-110 transition-transform">
              🎁
            </span>
            <span className="text-xs font-semibold mt-2 tracking-wide">
              Tap to Unbox
            </span>
          </button>
          <p className="text-xs text-gray-500">
            Click the gift box to reveal your birthday surprise
          </p>
        </div>
      ) : (
        <div className="space-y-6 animate-fadeIn">
          {/* Media Rendering */}
          {mediaUrl && mediaType === 'image' && (
            <div className="rounded-2xl overflow-hidden border border-white/80 shadow-sm bg-white">
              <img
                src={mediaUrl}
                alt={`Birthday surprise for ${recipientName}`}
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
            <div className="bg-white/90 border border-gray-200 rounded-2xl p-4 shadow-xs">
              <p className="text-xs font-semibold text-gray-600 mb-2">
                🎙️ Voice Wish from {senderName}
              </p>
              <audio src={mediaUrl} controls className="w-full" />
            </div>
          )}

          {/* Message Box */}
          {textMessage && (
            <div className="bg-white/85 backdrop-blur-xs border border-white rounded-2xl p-6 shadow-xs">
              <p className="text-gray-800 text-base sm:text-lg leading-relaxed whitespace-pre-line">
                {textMessage}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-xs text-gray-500">
            <span>🎈 Wishing you joy, health & big wins ahead!</span>
            <button
              type="button"
              onClick={() => setUnboxed(false)}
              style={{ color: accentColor }}
              className="font-semibold hover:underline cursor-pointer"
            >
              Wrap Gift Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BirthdaySurpriseView;