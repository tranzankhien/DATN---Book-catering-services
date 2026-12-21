import React, { useState } from 'react';
import { AlertCircle, Check, Eye, EyeOff, KeyRound } from 'lucide-react';

export interface ConfirmPasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  passwordToMatch?: string;
  placeholder?: string;
  required?: boolean;
  showLeadingIcon?: boolean;
  showMatchIndicator?: boolean;
  inputClassName?: string;
  labelClassName?: string;
  requiredMarkClassName?: string;
}

export const ConfirmPasswordField: React.FC<ConfirmPasswordFieldProps> = ({
  id,
  label,
  value,
  onChange,
  passwordToMatch = '',
  placeholder = 'Nhập lại mật khẩu mới',
  required = true,
  showLeadingIcon = false,
  showMatchIndicator = true,
  inputClassName,
  labelClassName,
  requiredMarkClassName = 'text-rose-500',
}) => {
  const [revealed, setRevealed] = useState(false);
  const isMatch = passwordToMatch.length > 0 && value.length > 0 && value === passwordToMatch;

  const baseInputClass =
    inputClassName ||
    `w-full rounded-xl border border-stone-300 bg-white ${
      showLeadingIcon ? 'pl-10' : 'px-4'
    } pr-10 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs`;

  return (
    <div>
      <label
        htmlFor={id}
        className={labelClassName || 'block text-xs font-semibold text-stone-700 mb-1'}
      >
        {label} {required && <span className={requiredMarkClassName}>*</span>}
      </label>
      <div className="relative">
        {showLeadingIcon && (
          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        )}
        <input
          id={id}
          type={revealed ? 'text' : 'password'}
          required={required}
          autoComplete="new-password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={baseInputClass}
        />
        <button
          type="button"
          onClick={() => setRevealed((prev) => !prev)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer p-1"
          tabIndex={-1}
          title={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-label={revealed ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
        >
          {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {showMatchIndicator && value.length > 0 && (
        <div
          className={`text-[11px] pt-1.5 flex items-center gap-1.5 ${
            isMatch ? 'text-emerald-700 font-medium' : 'text-rose-600 font-medium'
          }`}
        >
          {isMatch ? (
            <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
          )}
          <span>
            {isMatch ? 'Mật khẩu xác nhận khớp hoàn toàn' : 'Mật khẩu xác nhận chưa khớp'}
          </span>
        </div>
      )}
    </div>
  );
};
