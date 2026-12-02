import React, { useState } from 'react';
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
import { authService } from '../services/authService';
import { extractErrorMessage } from '../services/apiClient';
import { Logo } from '../components/ui/Logo';

export const InternalLoginPage: React.FC = () => {
  const { user, isAuthenticated, loginInternal, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<'LOGIN' | 'FORGOT' | 'RESET'>('LOGIN');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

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
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu nội bộ.');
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
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrorMsg(null);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!forgotEmail.trim()) {
      setErrorMsg('Vui lòng nhập email nội bộ.');
      return;
    }
    setForgotLoading(true);
    try {
      const msg = await authService.forgotPassword(forgotEmail.trim());
      setForgotMsg(msg);
      showToast('Đã gửi mã OTP đặt lại mật khẩu.', 'success');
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
      setErrorMsg('Vui lòng nhập đúng mã OTP 6 chữ số.');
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
            {mode === 'LOGIN' && (
              <>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-stone-100 px-3 py-0.5 text-xs font-semibold text-stone-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
                    <span>Đăng nhập Nội bộ (Admin / Nhân viên)</span>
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

                {isAuthenticated && user && (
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
                )}

                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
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
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@banquethub.vn"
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
                        id="internalPassword"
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

                {/* Quick Demo Fill Buttons for Internal Roles */}
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    Tài khoản nội bộ trải nghiệm mẫu:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => fillDemo('admin@banquethub.vn', 'Admin@123')}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:border-amber-600 transition-colors cursor-pointer shadow-xs"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                      <span className="truncate">Quản trị viên (Admin)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemo('employee@banquethub.vn', 'Employee@123')}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:border-stone-500 transition-colors cursor-pointer shadow-xs"
                    >
                      <Briefcase className="h-3.5 w-3.5 text-stone-700 shrink-0" />
                      <span className="truncate">Nhân viên vận hành (Employee)</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {mode === 'FORGOT' && (
              <>
                <div className="space-y-1.5">
                  <h1 className="text-xl font-bold text-stone-900">Khôi phục mật khẩu nội bộ</h1>
                  <p className="text-xs text-stone-500">
                    Nhập email công vụ để nhận mã xác thực OTP 6 chữ số.
                  </p>
                </div>
                {isAuthenticated && user && (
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
                )}

                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="admin@banquethub.vn"
                    className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 hover:bg-stone-800 py-3 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                  >
                    {forgotLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                    <span>Gửi mã OTP</span>
                  </button>
                  <div className="text-center">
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
                  <h1 className="text-xl font-bold text-stone-900">Đặt lại mật khẩu mới</h1>
                  <p className="text-xs text-stone-500">
                    Mã OTP đã gửi tới <strong>{forgotEmail}</strong>.
                  </p>
                </div>
                {forgotMsg && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    {forgotMsg}
                  </div>
                )}
                {isAuthenticated && user && (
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
                )}

                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Mã OTP 6 số"
                    className="w-full text-center tracking-[8px] text-lg font-bold rounded-xl border border-stone-300 bg-white py-2.5 text-stone-900 focus:border-amber-600 focus:outline-none"
                  />
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                      className="w-full rounded-xl border border-stone-300 bg-white pl-4 pr-10 py-2.5 text-sm text-stone-900 focus:border-amber-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 hover:bg-stone-800 py-3 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                  >
                    {forgotLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    <span>Xác nhận đổi mật khẩu</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
