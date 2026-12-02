import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LogIn,
  KeyRound,
  Mail,
  AlertCircle,
  Loader2,
  ShieldCheck,
  User,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { authService } from '../services/authService';
import { extractErrorMessage } from '../services/apiClient';
import { Logo } from '../components/ui/Logo';

export const LoginPage: React.FC = () => {
  const { user, isAuthenticated, loginCustomer, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<'LOGIN' | 'FORGOT' | 'RESET'>('LOGIN');

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState<string>('');
  const [resetCode, setResetCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [forgotLoading, setForgotLoading] = useState<boolean>(false);
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);

  const searchParams = new URLSearchParams(location.search);
  const redirectParam = searchParams.get('redirect');
  const fromPath = redirectParam || (location.state as { from?: string } | null)?.from;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    setSubmitting(true);
    try {
      const authRes = await loginCustomer({ email: email.trim(), password });

      if (authRes.emailVerificationRequired) {
        showToast('Tài khoản chưa được xác thực email. Hệ thống đã gửi mã OTP mới tới email của bạn!', 'info');
        navigate('/register', { state: { email: email.trim(), step: 'VERIFY_OTP' } });
        return;
      }

      const loggedInUser = authRes.user;
      showToast(`Kính chào ${loggedInUser.fullName}! Đăng nhập thành công.`, 'success');

      const targetRoute =
        fromPath && !fromPath.startsWith('/admin') && !fromPath.startsWith('/employee')
          ? fromPath
          : '/dishes';
      navigate(targetRoute, { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Email hoặc mật khẩu không chính xác.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrorMsg(null);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!forgotEmail.trim()) {
      setErrorMsg('Vui lòng nhập địa chỉ email của bạn.');
      return;
    }
    setForgotLoading(true);
    try {
      const msg = await authService.forgotPassword(forgotEmail.trim());
      setForgotMsg(msg);
      showToast('Đã gửi mã xác thực tới email của bạn!', 'success');
      setMode('RESET');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Không thể gửi yêu cầu đặt lại mật khẩu.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!resetCode.trim() || resetCode.trim().length !== 6) {
      setErrorMsg('Vui lòng nhập đúng mã xác thực OTP 6 số.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    setForgotLoading(true);
    try {
      const msg = await authService.resetPassword({
        email: forgotEmail.trim(),
        code: resetCode.trim(),
        newPassword,
      });
      showToast(msg, 'success');
      setEmail(forgotEmail.trim());
      setPassword('');
      setMode('LOGIN');
      setForgotMsg(null);
      setResetCode('');
      setNewPassword('');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Không thể đặt lại mật khẩu.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:py-16">
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs grid grid-cols-1 lg:grid-cols-12">
        {/* Left Side: Warm Light Brand Story Panel (BRIGHT & ELEGANT) */}
        <div className="lg:col-span-5 relative hidden lg:flex flex-col justify-between p-8 bg-gradient-to-br from-amber-50/70 via-stone-50 to-amber-100/40 border-r border-stone-200">
          <div className="relative z-10 space-y-3">
            <Logo size="md" />
            <p className="text-xs text-stone-600 leading-relaxed font-medium pt-1">
              Không gian ẩm thực đẳng cấp và giải pháp đặt tiệc trọn gói hàng đầu.
            </p>
          </div>

          <div className="relative z-10 space-y-3">
            <div className="space-y-2 text-xs text-stone-700">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Minh bạch định lượng nguyên liệu 1 bàn</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Tự do xây dựng thực đơn món tiệc</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Giữ chỗ an toàn 15 phút khi đặt đơn</span>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-200/80">
              <p className="text-[11px] text-stone-500 italic">
                "Định lượng chuẩn xác • Hương vị tinh hoa • Dịch vụ chu đáo."
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Auth Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
          {mode === 'LOGIN' && (
            <>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-900">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  <span>Cổng đăng nhập thành viên</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
                  Đăng nhập hệ thống
                </h1>
                <p className="text-xs text-stone-500">
                  Truy cập tài khoản để tự xây dựng thực đơn hoặc quản trị vận hành
                </p>
              </div>

              {isAuthenticated && user && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
                  <p className="font-semibold">
                    {user.role === 'ROLE_USER'
                      ? `Bạn đang đăng nhập với tài khoản khách hàng ${user.email}.`
                      : `Bạn đang đăng nhập tài khoản nội bộ (${user.email}). Cổng này chỉ dành cho Khách hàng.`}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={user.role === 'ROLE_ADMIN' ? '/admin' : user.role === 'ROLE_EMPLOYEE' ? '/employee/orders' : '/dishes'}
                      className="rounded-lg bg-amber-700 hover:bg-amber-800 text-white px-3 py-1.5 font-semibold"
                    >
                      {user.role === 'ROLE_USER' ? 'Vào trang đặt tiệc' : 'Về cổng nội bộ'}
                    </Link>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="rounded-lg border border-amber-300 bg-white hover:bg-amber-100/60 text-amber-900 px-3 py-1.5 font-semibold cursor-pointer"
                    >
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="loginEmail" className="block text-xs font-semibold text-stone-700 mb-1">
                    Địa chỉ email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="loginEmail"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@banquethub.vn"
                      className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-4 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="loginPassword"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Mật khẩu
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setForgotEmail(email);
                        setMode('FORGOT');
                      }}
                      className="text-xs font-semibold text-amber-700 hover:text-amber-800 hover:underline cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="loginPassword"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-10 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Đang xác thực thông tin...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      <span>Đăng nhập</span>
                    </>
                  )}
                </button>
              </form>

              {/* Quick Demo Fill Buttons — Customer Only */}
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  Tài khoản khách hàng trải nghiệm mẫu:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('user@banquethub.vn', 'User@123')}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:border-amber-600 transition-colors cursor-pointer shadow-xs"
                  >
                    <User className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">Khách hàng (user@banquethub.vn)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('khachvip@banquethub.vn', 'User@123')}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:border-amber-600 transition-colors cursor-pointer shadow-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                    <span className="truncate">Khách VIP (khachvip@banquethub.vn)</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-1 text-center text-xs text-stone-500">
                <p>
                  Chưa có tài khoản thành viên?{' '}
                  <Link to="/register" className="font-semibold text-amber-700 hover:underline">
                    Đăng ký tài khoản mới
                  </Link>
                </p>
                <p className="pt-2 border-t border-stone-100 text-[11px] text-stone-400">
                  Dành cho Quản trị viên &amp; Nhân sự vận hành:{' '}
                  <Link to="/internal/login" className="font-semibold text-stone-600 hover:text-amber-700 hover:underline inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" />
                    <span>Đăng nhập cổng nội bộ</span>
                  </Link>
                </p>
              </div>
            </>
          )}

          {mode === 'FORGOT' && (
            <>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-900">
                  <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                  <span>Quên mật khẩu</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
                  Khôi phục mật khẩu
                </h1>
                <p className="text-xs text-stone-500">
                  Nhập địa chỉ email tài khoản của bạn để nhận mã xác thực OTP 6 số.
                </p>
              </div>

              {isAuthenticated && user && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
                  <p className="font-semibold">
                    {user.role === 'ROLE_USER'
                      ? `Bạn đang đăng nhập với tài khoản khách hàng ${user.email}.`
                      : `Bạn đang đăng nhập tài khoản nội bộ (${user.email}). Cổng này chỉ dành cho Khách hàng.`}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={user.role === 'ROLE_ADMIN' ? '/admin' : user.role === 'ROLE_EMPLOYEE' ? '/employee/orders' : '/dishes'}
                      className="rounded-lg bg-amber-700 hover:bg-amber-800 text-white px-3 py-1.5 font-semibold"
                    >
                      {user.role === 'ROLE_USER' ? 'Vào trang đặt tiệc' : 'Về cổng nội bộ'}
                    </Link>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="rounded-lg border border-amber-300 bg-white hover:bg-amber-100/60 text-amber-900 px-3 py-1.5 font-semibold cursor-pointer"
                    >
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label htmlFor="forgotEmailInput" className="block text-xs font-semibold text-stone-700 mb-1">
                    Địa chỉ email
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
                      placeholder="name@banquethub.vn"
                      className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-4 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {forgotLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Đang gửi mã xác thực...</span>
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
                    onClick={() => {
                      setErrorMsg(null);
                      setMode('LOGIN');
                    }}
                    className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
                  >
                    ← Quay lại đăng nhập
                  </button>
                </div>
              </form>
            </>
          )}

          {mode === 'RESET' && (
            <>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-900">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Xác nhận mã OTP & Đặt mật khẩu mới</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
                  Đặt lại mật khẩu mới
                </h1>
                <p className="text-xs text-stone-500">
                  Mã OTP đã được gửi tới <strong>{forgotEmail}</strong>. Mã có hiệu lực trong 15 phút.
                </p>
              </div>

              {forgotMsg && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <Sparkles className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{forgotMsg}</span>
                </div>
              )}

              {isAuthenticated && user && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
                  <p className="font-semibold">
                    {user.role === 'ROLE_USER'
                      ? `Bạn đang đăng nhập với tài khoản khách hàng ${user.email}.`
                      : `Bạn đang đăng nhập tài khoản nội bộ (${user.email}). Cổng này chỉ dành cho Khách hàng.`}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={user.role === 'ROLE_ADMIN' ? '/admin' : user.role === 'ROLE_EMPLOYEE' ? '/employee/orders' : '/dishes'}
                      className="rounded-lg bg-amber-700 hover:bg-amber-800 text-white px-3 py-1.5 font-semibold"
                    >
                      {user.role === 'ROLE_USER' ? 'Vào trang đặt tiệc' : 'Về cổng nội bộ'}
                    </Link>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="rounded-lg border border-amber-300 bg-white hover:bg-amber-100/60 text-amber-900 px-3 py-1.5 font-semibold cursor-pointer"
                    >
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label htmlFor="resetCodeInput" className="block text-xs font-semibold text-stone-700 mb-1">
                    Mã xác thực OTP (6 số)
                  </label>
                  <input
                    id="resetCodeInput"
                    type="text"
                    required
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full text-center tracking-[8px] text-lg font-bold rounded-xl border border-stone-300 bg-white py-2.5 text-amber-900 placeholder:text-stone-300 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="resetNewPassword"
                    className="block text-xs font-semibold text-stone-700 mb-1"
                  >
                    Mật khẩu mới (tối thiểu 6 ký tự)
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="resetNewPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-10 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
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
                      setMode('FORGOT');
                    }}
                    className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
                  >
                    ← Gửi lại mã OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setMode('LOGIN');
                    }}
                    className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                  >
                    Về trang đăng nhập
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

