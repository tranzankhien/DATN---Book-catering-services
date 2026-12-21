import React, { useEffect, useState } from 'react';
import { Clock, AlertCircle } from 'lucide-react';
import { OtpTiming } from '../../common/enums';

export interface OtpExpiryNoticeProps {
  resetTrigger: number;
  validityMinutes?: number;
  className?: string;
}

const formatCountdown = (totalSeconds: number): string => {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const OtpExpiryNotice: React.FC<OtpExpiryNoticeProps> = ({
  resetTrigger,
  validityMinutes = OtpTiming.VALIDITY_MINUTES,
  className = '',
}) => {
  const totalSeconds = validityMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState<number>(totalSeconds);

  useEffect(() => {
    const expireAt = Date.now() + totalSeconds * 1000;
    setSecondsLeft(totalSeconds);

    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expireAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [resetTrigger, totalSeconds]);

  const isExpired = secondsLeft <= 0;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
        isExpired ? 'text-rose-600 font-semibold' : 'text-stone-500'
      } ${className}`}
    >
      {isExpired ? (
        <AlertCircle className="h-3 w-3 text-rose-600 shrink-0" />
      ) : (
        <Clock className="h-3 w-3 text-amber-700 shrink-0" />
      )}
      {isExpired ? (
        <span>Hết hiệu lực OTP</span>
      ) : (
        <>
          <span>Hiệu lực</span>
          <span className="font-mono font-semibold text-stone-800 tabular-nums">
            {formatCountdown(secondsLeft)}
          </span>
        </>
      )}
    </span>
  );
};
