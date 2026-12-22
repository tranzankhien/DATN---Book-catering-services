import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LogIn,
  KeyRound,
  Mail,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';
import { Logo } from '../components/ui/Logo';
import { ForgotPasswordFlow } from '../components/common/ForgotPasswordFlow';

export const LoginPage: React.FC = () => {
  const { user, isAuthenticated, loginCustomer, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [showForgotFlow, setShowForgotFlow] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const errorTimerRef = useRef<number | null>(null);

  const clearErrorTimer = () => {
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
  };

  const showTimedError = (msg: string) => {
    clearErrorTimer();
    setErrorMsg(msg);
    errorTimerRef.current = window.setTimeout(() => {
      setErrorMsg(null);
      errorTimerRef.current = null;
    }, 30000);
  };

  useEffect(() => clearErrorTimer, []);

  const searchParams = new URLSearchParams(location.search);
  const redirectParam = searchParams.get('redirect');
  const fromPath = redirectParam || (location.state as { from?: string } | null)?.from;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrorTimer();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      showTimedError('Vui lòng nhập đầy đủ email và mật khẩu.');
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
      showTimedError(msg);
      showToast(msg, 'error', msg.includes('tạm khóa') ? 30000 : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const portalBanner =
    isAuthenticated && user ? (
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
    ) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:py-16">
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs grid grid-cols-1 lg:grid-cols-12">
        {/* Left Side: Brand Panel */}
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
          {!showForgotFlow ? (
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
                  Truy cập tài khoản để tự xây dựng thực đơn và quản lý đơn đặt tiệc của bạn
                </p>
              </div>

              {portalBanner}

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
                        setShowForgotFlow(true);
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

              <div className="space-y-2 pt-1 text-center text-xs text-stone-500">
                <p>
                  Chưa có tài khoản thành viên?{' '}
                  <Link to="/register" className="font-semibold text-amber-700 hover:underline">
                    Đăng ký tài khoản mới
                  </Link>
                </p>
              </div>
            </>
          ) : (
            <ForgotPasswordFlow
              initialEmail={email}
              portalBanner={portalBanner}
              accent="amber"
              onBackToLogin={() => {
                setErrorMsg(null);
                setShowForgotFlow(false);
              }}
              onResetSuccess={(resetEmail) => {
                setEmail(resetEmail);
                setPassword('');
                setErrorMsg(null);
                setShowForgotFlow(false);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
