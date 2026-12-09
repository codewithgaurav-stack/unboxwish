import { useEffect, useState } from 'react';

const PARTICLES_BY_EFFECT = {
  balloons: ['🎈', '🎈', '🎉', '🎈', '🎈', '🎊'],
  hearts: ['❤️', '💖', '💕', '💘', '🌹', '💗'],
  sparkles: ['✨', '⭐', '🌟', '✨', '💫', '✨'],
};

const DecorationOverlay = ({
  effect = 'confetti',
  accentColor = '#6d28d9',
  active = true,
}) => {
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    if (!active) return;

    setBurstKey((prev) => prev + 1);

    if (effect !== 'confetti') return;

    let cancelled = false;

    const launchConfetti = async () => {
      try {
        const confettiModule = await import('canvas-confetti');
        const confetti = confettiModule.default || confettiModule;
        if (cancelled || typeof confetti !== 'function') return;

        confetti({
          particleCount: 70,
          spread: 75,
          origin: { y: 0.6 },
          colors: [accentColor, '#f59e0b', '#ec4899', '#38bdf8', '#a855f7'],
        });
      } catch {
        // canvas-confetti installed nahi hai toh silently skip karein
      }
    };

    launchConfetti();

    return () => {
      cancelled = true;
    };
  }, [effect, accentColor, active]);

  if (!active || effect === 'none' || effect === 'confetti') {
    return null;
  }

  const icons = PARTICLES_BY_EFFECT[effect] || PARTICLES_BY_EFFECT.sparkles;

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-20 select-none"
    >
      <style>{`
        @keyframes unboxFloatUp {
          0% {
            transform: translateY(110vh) translateX(0px) rotate(0deg) scale(0.9);
            opacity: 0;
          }
          15% {
            opacity: 0.9;
          }
          50% {
            transform: translateY(50vh) translateX(14px) rotate(8deg) scale(1);
          }
          100% {
            transform: translateY(-15vh) translateX(-14px) rotate(-8deg) scale(1.05);
            opacity: 0;
          }
        }
        .unbox-floating-item {
          position: absolute;
          bottom: -10%;
          animation-name: unboxFloatUp;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
      `}</style>

      {Array.from({ length: 14 }).map((_, idx) => {
        const symbol = icons[idx % icons.length];
        const leftPercent = ((idx * 7 + 4) % 92) + 2;
        const duration = 6 + (idx % 5) * 1.5;
        const delay = (idx % 6) * 0.7;
        const fontSize = 20 + (idx % 4) * 6;

        return (
          <span
            key={idx}
            className="unbox-floating-item"
            style={{
              left: `${leftPercent}%`,
              fontSize: `${fontSize}px`,
              animationDuration: `${duration}s`,
              animationDelay: `${delay}s`,
            }}
          >
            {symbol}
          </span>
        );
      })}
    </div>
  );
};

export default DecorationOverlay;