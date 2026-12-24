import React, { useEffect, useState } from 'react';

interface LiveClockProps {
  showSeconds?: boolean;
  className?: string;
}

function formatTime(date: Date, showSeconds: boolean): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    ...(showSeconds ? { second: '2-digit' } : {}),
    hour12: false,
  });
}

export const LiveClock: React.FC<LiveClockProps> = ({ showSeconds = false, className }) => {
  const [timeStr, setTimeStr] = useState(() => formatTime(new Date(), showSeconds));

  useEffect(() => {
    const tick = () => setTimeStr(formatTime(new Date(), showSeconds));
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [showSeconds]);

  return <span className={className}>{timeStr}</span>;
};
