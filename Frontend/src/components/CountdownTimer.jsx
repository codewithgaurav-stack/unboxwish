import { useEffect, useRef, useState } from 'react';

const getTimeLeft = (targetDate) => {
  const targetTime = new Date(targetDate).getTime();
  if (Number.isNaN(targetTime)) {
    return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const diff = targetTime - Date.now();
  if (diff <= 0) {
    return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  return {
    total: diff,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
};

const CountdownTimer = ({ targetDate, onComplete }) => {
  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(targetDate));
  const onCompleteRef = useRef(onComplete);
  const completedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    completedRef.current = false;
    const initial = getTimeLeft(targetDate);
    setTimeLeft(initial);

    if (initial.total <= 0) {
      completedRef.current = true;
      if (typeof onCompleteRef.current === 'function') {
        onCompleteRef.current();
      }
      return;
    }

    const interval = setInterval(() => {
      const updated = getTimeLeft(targetDate);
      setTimeLeft(updated);

      if (updated.total <= 0) {
        clearInterval(interval);
        if (!completedRef.current && typeof onCompleteRef.current === 'function') {
          completedRef.current = true;
          onCompleteRef.current();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  const boxes = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hours', value: timeLeft.hours },
    { label: 'Minutes', value: timeLeft.minutes },
    { label: 'Seconds', value: timeLeft.seconds },
  ];

  return (
    <div className="flex flex-wrap justify-center gap-4 my-6">
      {boxes.map((item) => (
        <div
          key={item.label}
          className="bg-purple-50 border border-purple-200 rounded-xl px-5 py-4 min-w-[84px] text-center shadow-xs"
        >
          <div className="text-3xl font-bold text-purple-700 tabular-nums">
            {String(item.value).padStart(2, '0')}
          </div>
          <div className="text-xs uppercase tracking-wider text-gray-500 mt-1">
            {item.label}
          </div>
        </div>
      ))}
    </div>
  );
};

export default CountdownTimer;