const BIRTHDAY_STYLES = [
  { id: 'birthday-festive', label: '🎉 Festive Party' },
  { id: 'birthday-pastel', label: '🎂 Pastel Sweet' },
];

const ANNIVERSARY_STYLES = [
  { id: 'anniversary-romantic', label: '💖 Romantic Rose' },
  { id: 'anniversary-royal', label: '👑 Royal Gold' },
];

const GENERAL_STYLES = [
  { id: 'default', label: '✨ Classic Purple' },
  { id: 'birthday-festive', label: '🎉 Festive Party' },
  { id: 'anniversary-romantic', label: '💖 Romantic Rose' },
];

const EFFECTS_BY_TYPE = {
  birthday: [
    { id: 'confetti', label: '🎊 Confetti' },
    { id: 'balloons', label: '🎈 Balloons' },
    { id: 'sparkles', label: '✨ Sparkles' },
    { id: 'none', label: 'None' },
  ],
  anniversary: [
    { id: 'hearts', label: '❤️ Hearts' },
    { id: 'sparkles', label: '✨ Sparkles' },
    { id: 'confetti', label: '🎊 Confetti' },
    { id: 'none', label: 'None' },
  ],
  general: [
    { id: 'confetti', label: '🎊 Confetti' },
    { id: 'sparkles', label: '✨ Sparkles' },
    { id: 'balloons', label: '🎈 Balloons' },
    { id: 'hearts', label: '❤️ Hearts' },
    { id: 'none', label: 'None' },
  ],
};

const COLOR_PRESETS = ['#6d28d9', '#db2777', '#e11d48', '#d97706', '#0284c7'];

const WishCustomizer = ({ occasion = '', themeConfig = {}, onChange }) => {
  const lowerOccasion = String(occasion).toLowerCase();
  const isBirthday =
    lowerOccasion.includes('birthday') || lowerOccasion.includes('bday');
  const isAnniversary = lowerOccasion.includes('anniversary');

  const mode = isBirthday
    ? 'birthday'
    : isAnniversary
    ? 'anniversary'
    : 'general';

  const styleOptions = isBirthday
    ? BIRTHDAY_STYLES
    : isAnniversary
    ? ANNIVERSARY_STYLES
    : GENERAL_STYLES;

  const effectOptions = EFFECTS_BY_TYPE[mode];

  const currentConfig = {
    themeStyle: themeConfig.themeStyle || styleOptions[0].id,
    accentColor: themeConfig.accentColor || '#6d28d9',
    decorationEffect: themeConfig.decorationEffect || effectOptions[0].id,
    headlineText: themeConfig.headlineText || '',
    milestoneDate: themeConfig.milestoneDate
      ? String(themeConfig.milestoneDate).slice(0, 10)
      : '',
    showMilestoneCounter: Boolean(themeConfig.showMilestoneCounter),
  };

  const updateField = (patch) => {
    if (typeof onChange === 'function') {
      onChange({ ...currentConfig, ...patch });
    }
  };

  return (
    <div className="border border-purple-100 bg-purple-50/40 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">
            {isBirthday
              ? '🎂 Birthday Page Decoration & Theme'
              : isAnniversary
              ? '💍 Anniversary Page Decoration & Theme'
              : '🎨 Surprise Page Decoration & Theme'}
          </h2>
          <p className="text-xs text-gray-500">
            Customize how the surprise page opens for the recipient
          </p>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-purple-200 text-purple-700 capitalize">
          {mode} mode
        </span>
      </div>

      {/* Theme Style Selector */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1.5">
          Theme Style
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          {styleOptions.map((style) => {
            const active = currentConfig.themeStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => updateField({ themeStyle: style.id })}
                className={`py-2 px-3 rounded-lg text-xs font-medium border text-left transition cursor-pointer ${
                  active
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {style.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Decoration Effect & Accent Color */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">
            Decoration Effect
          </label>
          <select
            value={currentConfig.decorationEffect}
            onChange={(e) => updateField({ decorationEffect: e.target.value })}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {effectOptions.map((fx) => (
              <option key={fx.id} value={fx.id}>
                {fx.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">
            Accent Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={currentConfig.accentColor}
              onChange={(e) => updateField({ accentColor: e.target.value })}
              className="h-9 w-11 rounded cursor-pointer border border-gray-300 bg-white p-0.5"
            />
            <div className="flex items-center gap-1.5">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updateField({ accentColor: hex })}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                  className={`w-6 h-6 rounded-full border transition cursor-pointer ${
                    currentConfig.accentColor.toLowerCase() === hex
                      ? 'ring-2 ring-offset-1 ring-gray-900 border-white'
                      : 'border-black/10'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Custom Headline */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          {isBirthday
            ? 'Custom Birthday Banner Text (Optional)'
            : isAnniversary
            ? 'Custom Anniversary Banner Text (Optional)'
            : 'Custom Headline Text (Optional)'}
        </label>
        <input
          type="text"
          maxLength={120}
          value={currentConfig.headlineText}
          onChange={(e) => updateField({ headlineText: e.target.value })}
          placeholder={
            isBirthday
              ? 'e.g., Happy 21st Birthday Rockstar!'
              : isAnniversary
              ? 'e.g., Forever & Always Together'
              : 'e.g., A Special Moment Just For You'
          }
          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      {/* Anniversary Milestone Counter Options */}
      {isAnniversary && (
        <div className="bg-white border border-rose-200 rounded-lg p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="showMilestoneCounter"
              className="text-xs font-medium text-gray-800 cursor-pointer"
            >
              Show Relationship / Anniversary Counter
            </label>
            <input
              id="showMilestoneCounter"
              type="checkbox"
              checked={currentConfig.showMilestoneCounter}
              onChange={(e) =>
                updateField({ showMilestoneCounter: e.target.checked })
              }
              className="h-4 w-4 accent-rose-600 rounded cursor-pointer"
            />
          </div>

          {currentConfig.showMilestoneCounter && (
            <div>
              <label className="block text-xs text-gray-600 mb-1">
                Start / Special Date
              </label>
              <input
                type="date"
                value={currentConfig.milestoneDate}
                onChange={(e) => updateField({ milestoneDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default WishCustomizer;