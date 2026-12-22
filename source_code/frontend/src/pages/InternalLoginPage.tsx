import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LogIn,
  KeyRound,
  Mail,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Briefcase,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';
import { Logo } from '../components/ui/Logo';
import { ForgotPasswordFlow } from '../components/common/ForgotPasswordFlow';

export const InternalLoginPage: React.FC = () => {
  const { user, isAuthenticated, loginInternal, logout } = useAuth();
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
      showTimedError('Vui lòng nhập đầy đủ email và mật khẩu nội bộ.');
      return;
    }

    setSubmitting(true);
    try {
      const authRes = await loginInternal({ email: email.trim(), password });
      const loggedInUser = authRes.user;
      showToast(`Xin chào ${loggedInUser.fullName}! Đã đăng nhập cổng nội bộ.`, 'success');

      if (loggedInUser.role === 'ROLE_ADMIN') {
        if (fromPath && fromPath.startsWith('/admin') && !fromPath.startsWith('/admin/login')) {
          navigate(fromPath, { replace: true });
        } else {
          navigate('/admin', { replace: true });
        }
        return;
      }

      if (loggedInUser.role === 'ROLE_EMPLOYEE') {
        if (fromPath && fromPath.startsWith('/employee')) {
          navigate(fromPath, { replace: true });
        } else {
          navigate('/employee/orders', { replace: true });
        }
        return;
      }

      navigate('/', { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Tài khoản hoặc mật khẩu không hợp lệ.');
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
            ? `Bạn đang đăng nhập tài khoản Khách hàng (${user.email}). Cổng này chỉ dành cho Quản trị viên & Nhân sự.`
            : `Bạn đang đăng nhập với tài khoản nội bộ ${user.email}.`}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            to={user.role === 'ROLE_ADMIN' ? '/admin' : user.role === 'ROLE_EMPLOYEE' ? '/employee/orders' : '/'}
            className="rounded-lg bg-stone-900 hover:bg-stone-800 text-white px-3 py-1.5 font-semibold"
          >
            {user.role === 'ROLE_USER' ? 'Về trang chủ khách hàng' : 'Vào hệ thống nội bộ'}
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
    <div className="min-h-screen bg-stone-100 flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-4 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-amber-700 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay về trang chủ khách hàng</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-semibold text-stone-700">
            <Lock className="h-3 w-3 text-amber-700" />
            <span>Khu vực vận hành nội bộ</span>
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm grid grid-cols-1 lg:grid-cols-12">
          {/* Left Executive Stone-900 Panel */}
          <div className="lg:col-span-5 hidden lg:flex flex-col justify-between p-8 bg-stone-900 text-stone-100 border-r border-stone-800">
            <div className="space-y-4">
              <Logo size="md" variant="light" />
              <div className="pt-2 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-400">
                  BanquetHub Operations Portal
                </p>
                <h2 className="text-lg font-bold text-white leading-snug">
                  Cổng Quản Trị &amp; Điều Phối Vận Hành Tiệc
                </h2>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Dành riêng cho Quản trị viên, Kế toán, Quản lý kho và Điều phối viên bếp.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-stone-300 border-t border-stone-800 pt-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
                <span>Kiểm soát công suất &amp; khung giờ nhận tiệc</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
                <span>Điều phối bếp, kho nguyên liệu &amp; nhập xuất</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
                <span>Chấm công, bảng lương &amp; báo cáo P&amp;L thực tế</span>
              </div>
            </div>
          </div>

          {/* Right Auth Form */}
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
            {!showForgotFlow ? (
              <>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-stone-100 px-3 py-0.5 text-xs font-semibold text-stone-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
                    <span>Cổng đăng nhập nội bộ</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
                    Truy cập hệ thống quản trị
                  </h1>
                  <p className="text-xs text-stone-500">
                    Tài khoản khách hàng vui lòng sử dụng cổng đăng nhập khách hàng tại{' '}
                    <Link to="/login" className="font-semibold text-amber-700 hover:underline">
                      /login
                    </Link>
                    .
                  </p>
                </div>

                {portalBanner}

                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
                  <div>
                    <label htmlFor="internalEmail" className="block text-xs font-semibold text-stone-700 mb-1">
                      Email công vụ
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input
                        id="internalEmail"
                        type="email"
                        required
                        autoComplete="off"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Nhập email công vụ"
                        className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-4 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="internalPassword" className="block text-xs font-semibold text-stone-700">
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
                        id="internalPassword"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="off"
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
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 hover:bg-stone-800 py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Đang xác thực quyền nội bộ...</span>
                      </>
                    ) : (
                      <>
                        <LogIn className="h-4 w-4" />
                        <span>Đăng nhập cổng nội bộ</span>
                      </>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <ForgotPasswordFlow
                initialEmail={email}
                emailLabel="Email công vụ"
                emailPlaceholder="Nhập email công vụ"
                titleStep1="Khôi phục mật khẩu nội bộ"
                subtitleStep1="Nhập email công vụ để nhận mã OTP."
                portalBanner={portalBanner}
                accent="stone"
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
    </div>
  );
};
