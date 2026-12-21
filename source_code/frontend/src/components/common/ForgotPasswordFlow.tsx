import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../hooks/useToast';
import {
  PasswordStrength,
  vietnamesePasswordStrengthMessages,
  createVietnamesePasswordRules,
} from '../arc/password-strength/password-strength';
import { ConfirmPasswordField } from './ConfirmPasswordField';
import { OtpExpiryNotice } from './OtpExpiryNotice';
import { LoginAuthMode, OtpTiming, SecurityMessage } from '../../common/enums';

const resetPasswordRules = createVietnamesePasswordRules(6);

export interface ForgotPasswordFlowProps {
  initialEmail?: string;
  emailLabel?: string;
  emailPlaceholder?: string;
  titleStep1?: string;
  subtitleStep1?: string;
  portalBanner?: React.ReactNode;
  accent?: 'amber' | 'stone';
  onBackToLogin: () => void;
  onResetSuccess: (resetEmail: string) => void;
}

export const ForgotPasswordFlow: React.FC<ForgotPasswordFlowProps> = ({
  initialEmail = '',
  emailLabel = 'Địa chỉ email',
  emailPlaceholder = 'name@banquethub.vn',
  titleStep1 = 'Khôi phục mật khẩu',
  subtitleStep1 = 'Nhập email đã đăng ký để nhận mã OTP.',
  portalBanner,
  accent = 'amber',
  onBackToLogin,
  onResetSuccess,
}) => {
  const { showToast } = useToast();

  const [step, setStep] = useState<
    LoginAuthMode.FORGOT | LoginAuthMode.VERIFY_OTP | LoginAuthMode.RESET
  >(LoginAuthMode.FORGOT);
  const [forgotEmail, setForgotEmail] = useState<string>(initialEmail);
  const [resetCode, setResetCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [forgotLoading, setForgotLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState<number>(0);
  const [otpIssuedSeq, setOtpIssuedSeq] = useState<number>(0);

  useEffect(() => {
    setForgotEmail(initialEmail);
  }, [initialEmail]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  const primaryButtonClass =
    accent === 'stone'
      ? 'bg-stone-900 hover:bg-stone-800'
      : 'bg-amber-700 hover:bg-amber-800';

  const requestForgotOtp = async (isResend = false) => {
    setErrorMsg(null);
    if (!forgotEmail.trim()) {
      setErrorMsg(SecurityMessage.FORGOT_EMAIL_REQUIRED);
      return;
    }
    setForgotLoading(true);
    try {
      const msg = await authService.forgotPassword(forgotEmail.trim());
      if (!isResend) {
        setResetCode('');
      }
      setOtpCooldown(OtpTiming.RESEND_COOLDOWN_SECONDS);
      setOtpIssuedSeq((seq) => seq + 1);
      showToast(msg, 'success');
      setStep(LoginAuthMode.VERIFY_OTP);
    } catch (err) {
      const msg = extractErrorMessage(err, SecurityMessage.FORGOT_REQUEST_ERROR);
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await requestForgotOtp(false);
  };

  const handleVerifyResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanCode = resetCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorMsg(SecurityMessage.OTP_INVALID_FORMAT);
      return;
    }
    setForgotLoading(true);
    try {
      const msg = await authService.verifyResetOtp({
        email: forgotEmail.trim(),
        code: cleanCode,
      });
      setNewPassword('');
      setConfirmNewPassword('');
      showToast(msg, 'success');
      setStep(LoginAuthMode.RESET);
    } catch (err) {
      const msg = extractErrorMessage(err, SecurityMessage.VERIFY_OTP_ERROR);
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!/^\d{6}$/.test(resetCode.trim())) {
      setErrorMsg(SecurityMessage.OTP_INVALID_FORMAT);
      setStep(LoginAuthMode.VERIFY_OTP);
      return;
    }
    if (newPassword.trim().length < 6 || newPassword !== newPassword.trim()) {
      setErrorMsg(SecurityMessage.INVALID_PASSWORD_FORMAT);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg(SecurityMessage.CONFIRM_PASSWORD_MISMATCH);
      return;
    }
    setForgotLoading(true);
    try {
      const msg = await authService.resetPassword({
        email: forgotEmail.trim(),
        code: resetCode.trim(),
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      showToast(msg, 'success');
      const doneEmail = forgotEmail.trim();
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setOtpCooldown(0);
      onResetSuccess(doneEmail);
    } catch (err) {
      const msg = extractErrorMessage(err, SecurityMessage.RESET_PASSWORD_ERROR);
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  if (step === LoginAuthMode.FORGOT) {
    return (
      <>
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-900">
            <KeyRound className="h-3.5 w-3.5 text-amber-600" />
            <span>Bước 1: Nhập email tài khoản</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
            {titleStep1}
          </h1>
          <p className="text-xs text-stone-500">{subtitleStep1}</p>
        </div>

        {portalBanner}

        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div>
            <label htmlFor="forgotEmailInput" className="block text-xs font-semibold text-stone-700 mb-1">
              {emailLabel}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="forgotEmailInput"
                type="email"
                required
                autoComplete="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder={emailPlaceholder}
                className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-4 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={forgotLoading}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl ${primaryButtonClass} py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer`}
          >
            {forgotLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang kiểm tra email &amp; gửi OTP...</span>
              </>
            ) : (
              <>
                <Mail className="h-4 w-4" />
                <span>Gửi mã OTP qua email</span>
              </>
            )}
          </button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={onBackToLogin}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              ← Quay lại đăng nhập
            </button>
          </div>
        </form>
      </>
    );
  }

  if (step === LoginAuthMode.VERIFY_OTP) {
    return (
      <>
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-900">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
            <span>Bước 2: Xác thực mã OTP</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
            Nhập mã OTP
          </h1>
          <p className="text-xs text-stone-500">
            Mã OTP đã được gửi tới <strong>{forgotEmail}</strong>.
          </p>
        </div>

        {portalBanner}

        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleVerifyResetOtp} className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor="resetCodeInput" className="text-xs font-semibold text-stone-700">
                Mã xác thực OTP
              </label>
              <OtpExpiryNotice resetTrigger={otpIssuedSeq} />
            </div>
            <input
              id="resetCodeInput"
              type="text"
              inputMode="numeric"
              autoFocus
              required
              maxLength={6}
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full text-center tracking-[8px] text-lg font-bold rounded-xl border border-stone-300 bg-white py-2.5 text-amber-900 placeholder:text-stone-300 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
            />
          </div>

          <button
            type="submit"
            disabled={forgotLoading || resetCode.length !== 6}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl ${primaryButtonClass} py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer`}
          >
            {forgotLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Xác thực mã OTP</span>
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              disabled={otpCooldown > 0 || forgotLoading}
              onClick={() => requestForgotOtp(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800 disabled:text-stone-400 cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {otpCooldown > 0 ? `Gửi lại sau ${otpCooldown}s` : 'Gửi lại mã OTP'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setStep(LoginAuthMode.FORGOT);
              }}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              ← Đổi email khác
            </button>
          </div>
        </form>
      </>
    );
  }

  return (
    <>
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>Bước 3: Đặt lại mật khẩu mới</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
          Tạo mật khẩu mới
        </h1>
        <p className="text-xs text-stone-500">
          Nhập mật khẩu mới cho tài khoản <strong>{forgotEmail}</strong>.
        </p>
      </div>

      {portalBanner}

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleResetPassword} className="space-y-4">
        <PasswordStrength
          id="resetNewPassword"
          label="Mật khẩu mới *"
          value={newPassword}
          onValueChange={(next) => setNewPassword(next)}
          required
          minLength={6}
          placeholder="Tối thiểu 6 ký tự"
          shortLength={6}
          rules={resetPasswordRules}
          messages={vietnamesePasswordStrengthMessages}
        />

        <ConfirmPasswordField
          id="resetConfirmNewPassword"
          label="Nhập lại mật khẩu mới"
          value={confirmNewPassword}
          onChange={setConfirmNewPassword}
          passwordToMatch={newPassword}
          placeholder="Nhập lại mật khẩu mới"
          showLeadingIcon
          requiredMarkClassName="text-amber-700"
        />

        <button
          type="submit"
          disabled={forgotLoading}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl ${primaryButtonClass} py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer`}
        >
          {forgotLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang cập nhật mật khẩu...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              <span>Xác nhận đổi mật khẩu</span>
            </>
          )}
        </button>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setStep(LoginAuthMode.VERIFY_OTP);
            }}
            className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            ← Quay lại bước nhập OTP
          </button>
          <button
            type="button"
            onClick={onBackToLogin}
            className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
          >
            Về trang đăng nhập
          </button>
        </div>
      </form>
    </>
  );
};
