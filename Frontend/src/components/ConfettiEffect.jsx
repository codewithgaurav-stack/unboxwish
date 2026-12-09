import { useEffect } from 'react';
import confetti from 'canvas-confetti';

const ConfettiEffect = ({ trigger = true }) => {
  useEffect(() => {
    if (!trigger) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return;

    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
    });

    const timer = setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [trigger]);

  return null;
};

export default ConfettiEffect;