import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Clock } from 'lucide-react';

export interface TimeDisableResult {
  disabled: boolean;
  reason?: string;
}

interface TimeWheelPickerProps {
  value: string; // HH:mm
  onChange: (time: string) => void;
  label?: string;
  required?: boolean;
  ariaLabel?: string;
  helperText?: React.ReactNode;
  minHour?: number;
  maxHour?: number;
  minuteStep?: number;
  disabled?: boolean;
  placeholder?: string;
  isTimeDisabled?: (hhmm: string) => TimeDisableResult;
}

export const TimeWheelPicker: React.FC<TimeWheelPickerProps> = ({
  value = '18:00',
  onChange,
  label,
  required = false,
  ariaLabel,
  helperText,
  minHour = 0,
  maxHour = 23,
  minuteStep = 5,
  disabled = false,
  placeholder = 'Chọn giờ',
  isTimeDisabled,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeHourRef = useRef<HTMLButtonElement | null>(null);
  const activeMinuteRef = useRef<HTMLButtonElement | null>(null);

  const safeValue = /^\d{2}:\d{2}$/.test(value) ? value : '';
  const [rawHour = '', rawMinute = ''] = safeValue.split(':');
  const curHour = rawHour ? rawHour.padStart(2, '0') : '';
  const curMinute = rawMinute ? rawMinute.padStart(2, '0') : '';

  const hours = useMemo(() => {
    const start = Math.max(0, Math.min(23, minHour));
    const end = Math.max(start, Math.min(23, maxHour));
    return Array.from({ length: end - start + 1 }, (_, i) => String(start + i).padStart(2, '0'));
  }, [minHour, maxHour]);

  const minutes = useMemo(() => {
    const step = minuteStep > 0 && minuteStep <= 30 ? minuteStep : 5;
    const list: string[] = [];
    for (let m = 0; m < 60; m += step) {
      list.push(String(m).padStart(2, '0'));
    }
    return list;
  }, [minuteStep]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    activeHourRef.current?.scrollIntoView?.({ block: 'nearest' });
    activeMinuteRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [isOpen]);

  const hourStatuses = useMemo(() => {
    const map = new Map<string, TimeDisableResult>();
    for (const h of hours) {
      if (!isTimeDisabled) {
        map.set(h, { disabled: false });
        continue;
      }
      const statuses = minutes.map((m) => isTimeDisabled(`${h}:${m}`));
      const allDisabled = statuses.every((s) => s.disabled);
      const firstReason = statuses.find((s) => s.disabled && s.reason)?.reason;
      map.set(h, { disabled: allDisabled, reason: allDisabled ? firstReason : undefined });
    }
    return map;
  }, [hours, minutes, isTimeDisabled]);

  const minuteStatuses = useMemo(() => {
    const targetHour = curHour || hours[0] || '08';
    const map = new Map<string, TimeDisableResult>();
    for (const m of minutes) {
      map.set(m, isTimeDisabled ? isTimeDisabled(`${targetHour}:${m}`) : { disabled: false });
    }
    return map;
  }, [curHour, hours, minutes, isTimeDisabled]);

  const disabledReasonNotice = useMemo(() => {
    const reasons = new Set<string>();
    for (const m of minutes) {
      const st = minuteStatuses.get(m);
      if (st?.disabled && st.reason) reasons.add(st.reason);
    }
    for (const h of hours) {
      const st = hourStatuses.get(h);
      if (st?.disabled && st.reason) reasons.add(st.reason);
    }
    if (reasons.size === 0) return null;
    const specific = Array.from(reasons).filter((r) => !r.startsWith('Ngoài khung giờ'));
    const display = specific.length > 0 ? specific : Array.from(reasons);
    return display.slice(0, 2).join(' • ');
  }, [hours, minutes, hourStatuses, minuteStatuses]);

  const handleSelectHour = (h: string) => {
    const hourState = hourStatuses.get(h);
    if (hourState?.disabled) return;
    const candidateMinute = curMinute || minutes[0] || '00';
    if (!isTimeDisabled || !isTimeDisabled(`${h}:${candidateMinute}`).disabled) {
      onChange(`${h}:${candidateMinute}`);
      return;
    }
    const firstValidMinute = minutes.find((m) => !isTimeDisabled(`${h}:${m}`).disabled);
    if (firstValidMinute) {
      onChange(`${h}:${firstValidMinute}`);
    }
  };

  const handleSelectMinute = (m: string) => {
    const targetHour = curHour || hours.find((h) => !hourStatuses.get(h)?.disabled) || hours[0] || '08';
    const next = `${targetHour}:${m}`;
    if (isTimeDisabled && isTimeDisabled(next).disabled) return;
    onChange(next);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full space-y-1.5">
      {label && (
        <label className="block text-xs font-semibold text-stone-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || label || 'Chọn thời gian'}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm transition-colors shadow-xs focus:outline-none ${
          disabled
            ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
            : isOpen
            ? 'border-amber-600 bg-white text-stone-900 ring-1 ring-amber-600 cursor-pointer'
            : 'border-stone-300 bg-stone-50/50 text-stone-900 hover:border-amber-400 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 cursor-pointer'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <Clock className={`h-4 w-4 shrink-0 ${disabled ? 'text-stone-400' : 'text-amber-700'}`} />
          <span className="font-bold tabular-nums truncate">
            {disabled && !safeValue ? placeholder : safeValue || placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-stone-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-amber-700' : ''
          }`}
        />
      </button>

      {helperText && (
        <div className="text-[11px] text-stone-500">{helperText}</div>
      )}

      {isOpen && !disabled && (
        <div
          role="dialog"
          aria-label={`${ariaLabel || label || 'Chọn giờ'} - Bảng chọn giờ phút`}
          className="absolute left-0 top-[calc(100%+4px)] z-50 w-56 rounded-2xl border border-stone-200 bg-white p-3 shadow-xl"
        >
          <div className="grid grid-cols-2 gap-2">
            {/* Hours Column */}
            <div className="flex flex-col">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-stone-400 text-center pb-1.5 mb-1 border-b border-stone-100">
                Giờ
              </div>
              <div
                aria-label="Cột giờ"
                className="max-h-48 overflow-y-auto pr-1 flex flex-col gap-1"
              >
                {hours.map((h) => {
                  const active = curHour === h;
                  const state = hourStatuses.get(h);
                  const isDisabled = Boolean(state?.disabled);
                  return (
                    <button
                      key={h}
                      ref={active ? activeHourRef : undefined}
                      type="button"
                      disabled={isDisabled}
                      title={isDisabled ? state?.reason : `${h} giờ`}
                      onClick={() => handleSelectHour(h)}
                      className={`py-1.5 rounded-lg text-xs font-semibold tabular-nums text-center transition-colors ${
                        isDisabled
                          ? 'text-stone-300 cursor-not-allowed line-through bg-stone-50/60'
                          : active
                          ? 'bg-amber-700 text-white font-bold shadow-2xs cursor-pointer'
                          : 'text-stone-700 hover:bg-amber-50 hover:text-amber-900 cursor-pointer'
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minutes Column */}
            <div className="flex flex-col">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-stone-400 text-center pb-1.5 mb-1 border-b border-stone-100">
                Phút
              </div>
              <div
                aria-label="Cột phút"
                className="max-h-48 overflow-y-auto pr-1 flex flex-col gap-1"
              >
                {minutes.map((m) => {
                  const active = curMinute === m;
                  const state = minuteStatuses.get(m);
                  const isDisabled = Boolean(state?.disabled);
                  return (
                    <button
                      key={m}
                      ref={active ? activeMinuteRef : undefined}
                      type="button"
                      disabled={isDisabled}
                      title={isDisabled ? state?.reason : `${curHour || hours[0] || '08'}:${m}`}
                      onClick={() => handleSelectMinute(m)}
                      className={`py-1.5 rounded-lg text-xs font-semibold tabular-nums text-center transition-colors ${
                        isDisabled
                          ? 'text-stone-300 cursor-not-allowed line-through bg-stone-50/60'
                          : active
                          ? 'bg-amber-700 text-white font-bold shadow-2xs cursor-pointer'
                          : 'text-stone-700 hover:bg-amber-50 hover:text-amber-900 cursor-pointer'
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {disabledReasonNotice && (
            <div className="mt-2 pt-2 border-t border-stone-100 text-[10.5px] text-stone-500 text-center leading-snug">
              Một số mốc bị khóa: <span className="font-medium text-amber-800">{disabledReasonNotice}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
