import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Shield,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  Calendar,
  Clock,
  Save,
  Lock,
  Eye,
  EyeOff,
  Briefcase,
  Users,
  Receipt,
  ChevronRight,
  ShieldCheck,
  RefreshCw,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { userService, type ChangePasswordPayload, type UpdateProfilePayload } from '../services/userService';
import type { Role } from '../services/types';
import {
  UserRole,
  SecurityOtpStep,
  SecurityMessage,
  OtpTiming,
  requiresChangePasswordOtp,
  getRoleMeta,
  formatOtpSentToast,
} from '../common/enums';
import { OtpExpiryNotice } from '../components/common/OtpExpiryNotice';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';
import {
  PasswordStrength,
  vietnamesePasswordStrengthMessages,
  createVietnamesePasswordRules,
} from '../components/arc/password-strength/password-strength';
import { ConfirmPasswordField } from '../components/common/ConfirmPasswordField';

const changePasswordRules = createVietnamesePasswordRules(6);

export const UserProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');

  // Profile Form state
  const [profileForm, setProfileForm] = useState<UpdateProfilePayload>({
    fullName: '',
    phone: '',
  });
  const [profileLoading, setProfileLoading] = useState<boolean>(false);

  // Security / Password Form state
  const [passwordForm, setPasswordForm] = useState<ChangePasswordPayload>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrentPass, setShowCurrentPass] = useState<boolean>(false);
  const [passwordLoading, setPasswordLoading] = useState<boolean>(false);

  // Admin Email OTP state for change-password
  const needsEmailOtp = requiresChangePasswordOtp(user?.role);
  const [otpStep, setOtpStep] = useState<SecurityOtpStep>(SecurityOtpStep.FORM);
  const [otpCode, setOtpCode] = useState<string>('');
  const [otpTargetEmail, setOtpTargetEmail] = useState<string>('');
  const [otpRequesting, setOtpRequesting] = useState<boolean>(false);
  const [otpCooldown, setOtpCooldown] = useState<number>(0);
  const [otpIssuedSeq, setOtpIssuedSeq] = useState<number>(0);
  const [otpValidityMinutes, setOtpValidityMinutes] = useState<number>(OtpTiming.VALIDITY_MINUTES);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.fullName.trim()) {
      showToast(SecurityMessage.FULL_NAME_REQUIRED, 'error');
      return;
    }
    const cleanPhone = profileForm.phone?.trim() || '';
    if (cleanPhone && !/^(0|\+84)[0-9]{9,10}$/.test(cleanPhone)) {
      showToast(SecurityMessage.INVALID_PHONE, 'error');
      return;
    }
    try {
      setProfileLoading(true);
      await userService.updateProfile({
        fullName: profileForm.fullName.trim(),
        phone: cleanPhone || undefined,
      });
      await refreshProfile();
      showToast(SecurityMessage.PROFILE_UPDATE_SUCCESS, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, SecurityMessage.PROFILE_UPDATE_ERROR), 'error');
    } finally {
      setProfileLoading(false);
    }
  };

  const validatePasswordForm = (): boolean => {
    if (!passwordForm.currentPassword) {
      showToast(SecurityMessage.CURRENT_PASSWORD_REQUIRED, 'error');
      return false;
    }
    if (
      passwordForm.newPassword.trim().length < 6 ||
      passwordForm.newPassword !== passwordForm.newPassword.trim()
    ) {
      showToast(SecurityMessage.INVALID_PASSWORD_FORMAT, 'error');
      return false;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast(SecurityMessage.CONFIRM_PASSWORD_MISMATCH, 'error');
      return false;
    }
    if (passwordForm.currentPassword === passwordForm.newPassword) {
      showToast(SecurityMessage.NEW_PASSWORD_SAME_AS_CURRENT, 'error');
      return false;
    }
    return true;
  };

  const handleRequestAdminOtp = async (isResend = false) => {
    if (!validatePasswordForm()) return;
    try {
      setOtpRequesting(true);
      const res = await userService.requestChangePasswordOtp(passwordForm.currentPassword);
      setOtpTargetEmail(res?.email || user?.email || '');
      setOtpStep(SecurityOtpStep.VERIFY_OTP);
      if (!isResend) {
        setOtpCode('');
      }
      setOtpCooldown(OtpTiming.RESEND_COOLDOWN_SECONDS);
      setOtpValidityMinutes(res?.expiresInMinutes || OtpTiming.VALIDITY_MINUTES);
      setOtpIssuedSeq((seq) => seq + 1);
      showToast(formatOtpSentToast(res?.email || user?.email), 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, SecurityMessage.OTP_REQUEST_ERROR), 'error');
    } finally {
      setOtpRequesting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePasswordForm()) return;

    if (needsEmailOtp && otpStep === SecurityOtpStep.FORM) {
      await handleRequestAdminOtp(false);
      return;
    }

    if (needsEmailOtp) {
      const cleanOtp = otpCode.trim();
      if (!/^\d{6}$/.test(cleanOtp)) {
        showToast(SecurityMessage.OTP_INVALID_FORMAT, 'error');
        return;
      }
    }

    try {
      setPasswordLoading(true);
      const payload: ChangePasswordPayload = needsEmailOtp
        ? { ...passwordForm, otpCode: otpCode.trim() }
        : passwordForm;
      await userService.changePassword(payload);
      showToast(SecurityMessage.CHANGE_PASSWORD_SUCCESS, 'success');
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setOtpCode('');
      setOtpStep(SecurityOtpStep.FORM);
      setOtpCooldown(0);
    } catch (err) {
      showToast(
        extractErrorMessage(
          err,
          needsEmailOtp
            ? SecurityMessage.ADMIN_CHANGE_PASSWORD_ERROR
            : SecurityMessage.CHANGE_PASSWORD_ERROR
        ),
        'error'
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const getRoleBadge = (role?: Role) => {
    const meta = getRoleMeta(role);
    switch (role) {
      case UserRole.ADMIN:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 px-3 py-1 text-xs font-bold">
            <Shield className="h-3.5 w-3.5 text-purple-700" />
            <span>{meta.badgeLabel}</span>
          </span>
        );
      case UserRole.EMPLOYEE:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 px-3 py-1 text-xs font-bold">
            <Briefcase className="h-3.5 w-3.5 text-blue-700" />
            <span>{meta.badgeLabel}</span>
          </span>
        );
      case UserRole.USER:
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1 text-xs font-bold">
            <Users className="h-3.5 w-3.5 text-emerald-700" />
            <span>{meta.badgeLabel}</span>
          </span>
        );
    }
  };

  const getRoleLabel = (role?: Role) => getRoleMeta(role).label;

  const formatDate = (isoStr?: string | null) => {
    if (!isoStr) return '—';
    try {
      return new Date(isoStr).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#fdfcfa] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="bg-white rounded-3xl border border-stone-200/90 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-600 to-amber-800 text-white flex items-center justify-center text-2xl font-bold shadow-md shadow-amber-800/20 shrink-0">
                {user?.fullName?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
                  {user?.fullName}
                </h1>
                <div className="flex items-center gap-2 text-xs text-stone-500">
                  <Mail className="h-3.5 w-3.5 text-stone-400" />
                  <span>{user?.email}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center">
              {getRoleBadge(user?.role)}
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 border-t border-stone-100 mt-6 pt-4">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-amber-100 text-amber-950 border border-amber-300 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/70'
              }`}
            >
              <User className="h-4 w-4" />
              <span>Hồ sơ cá nhân</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('security')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'security'
                  ? 'bg-amber-100 text-amber-950 border border-amber-300 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/70'
              }`}
            >
              <KeyRound className="h-4 w-4" />
              <span>Bảo mật & Đổi mật khẩu</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Profile Details */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white rounded-3xl border border-stone-200/90 p-6 sm:p-8 shadow-xs">
              <h2 className="text-base font-bold text-stone-900 mb-1">Chỉnh sửa thông tin liên hệ</h2>
              <p className="text-xs text-stone-500 mb-6">
                Cập nhật họ tên và số điện thoại để nhà hàng dễ dàng phục vụ và liên hệ điều phối tiệc.
              </p>

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Họ và tên <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="w-full text-xs rounded-xl border border-stone-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 bg-stone-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">Email tài khoản</label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full text-xs rounded-xl border border-stone-200 px-4 py-3 bg-stone-100 text-stone-500 cursor-not-allowed font-mono"
                  />
                  <p className="text-[11px] text-stone-400 mt-1">
                    Email là định danh đăng nhập duy nhất và không thể thay đổi.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">Số điện thoại liên lạc</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="Ví dụ: 0901234567"
                    className="w-full text-xs rounded-xl border border-stone-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 bg-stone-50/50 font-mono"
                  />
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={profileLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-5 py-2.5 text-xs font-bold shadow-sm transition-[color,background-color,border-color,box-shadow] cursor-pointer disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>{profileLoading ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Account Info Sidebar */}
            <div className="space-y-4">
              <div className="bg-white rounded-3xl border border-stone-200/90 p-5 shadow-xs space-y-3">
                <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wider">Thông tin tài khoản</h3>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                    <span className="text-stone-500">Mã tài khoản:</span>
                    <span className="font-mono font-bold text-stone-900">#{user?.id}</span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                    <span className="text-stone-500">Ngày tham gia:</span>
                    <span className="font-medium text-stone-900">{formatDate(user?.createdAt)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500">Phân quyền:</span>
                    <span className="font-semibold text-amber-800">{getRoleLabel(user?.role)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200/90 p-5 shadow-xs space-y-3 text-xs">
                <div className="flex items-center gap-2 font-bold text-stone-900">
                  <Receipt className="h-4 w-4 text-amber-700" />
                  <span>Đơn tiệc của bạn</span>
                </div>
                <p className="text-stone-500 text-[11px] leading-relaxed">
                  Theo dõi danh sách các đơn tiệc đã đặt, kiểm tra tiến độ phục vụ và xem hóa đơn điện tử.
                </p>
                <Link
                  to="/my-orders"
                  className="inline-flex items-center justify-between w-full rounded-xl bg-amber-50 hover:bg-amber-100/80 text-amber-900 border border-amber-200/80 px-3.5 py-2.5 font-bold text-xs transition-colors"
                >
                  <span>Xem lịch sử đơn tiệc</span>
                  <ChevronRight className="h-4 w-4 text-amber-700" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Security & Change Password */}
        {activeTab === 'security' && (
          <div className="max-w-xl mx-auto bg-white rounded-3xl border border-stone-200/90 p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-stone-900 mb-1">Đổi mật khẩu tài khoản</h2>
              <p className="text-xs text-stone-500">
                {needsEmailOtp
                  ? 'Quản trị viên cần xác thực mã OTP qua email khi đổi mật khẩu.'
                  : 'Nhập mật khẩu hiện tại và tạo mật khẩu mới tối thiểu 6 ký tự.'}
              </p>
            </div>

            {needsEmailOtp && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
                <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Bảo mật 2 lớp qua Email OTP</p>
                  <p className="text-[11px] text-amber-900/90 mt-0.5">
                    Mã OTP sẽ gửi tới email{' '}
                    <span className="font-mono font-semibold">{user?.email}</span>.
                  </p>
                </div>
              </div>
            )}

            {needsEmailOtp && otpStep === SecurityOtpStep.VERIFY_OTP ? (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>
                    Đã gửi mã OTP đến <strong className="font-mono">{otpTargetEmail || user?.email}</strong>
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="adminChangePasswordOtp" className="text-xs font-bold text-stone-700">
                      Mã xác thực OTP <span className="text-rose-500">*</span>
                    </label>
                    <OtpExpiryNotice
                      resetTrigger={otpIssuedSeq}
                      validityMinutes={otpValidityMinutes}
                    />
                  </div>
                  <input
                    id="adminChangePasswordOtp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Nhập 6 chữ số OTP"
                    className="w-full text-center tracking-[0.4em] font-mono text-lg font-bold py-3 px-4 rounded-xl border border-stone-300 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 focus:outline-none bg-stone-50/40 text-stone-900"
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      disabled={otpCooldown > 0 || otpRequesting}
                      onClick={() => handleRequestAdminOtp(true)}
                      className="inline-flex items-center gap-1.5 font-semibold text-amber-700 hover:text-amber-800 disabled:text-stone-400 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {otpRequesting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {otpCooldown > 0 ? `Gửi lại sau ${otpCooldown}s` : 'Gửi lại mã OTP'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep(SecurityOtpStep.FORM);
                        setOtpCode('');
                      }}
                      className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-800 font-medium cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Quay lại sửa mật khẩu</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={passwordLoading || otpCode.length !== 6}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-5 py-2.5 text-xs font-bold shadow-sm transition-[color,background-color,border-color,box-shadow] cursor-pointer disabled:opacity-50"
                  >
                    {passwordLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    <span>{passwordLoading ? 'Đang cập nhật...' : 'Xác nhận OTP & Cập nhật'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Mật khẩu hiện tại <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPass ? 'text' : 'password'}
                      required
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      placeholder="Nhập mật khẩu hiện đang dùng"
                      className="w-full text-xs rounded-xl border border-stone-200 px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 bg-stone-50/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                    >
                      {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <PasswordStrength
                  id="profileNewPassword"
                  label="Mật khẩu mới *"
                  value={passwordForm.newPassword}
                  onValueChange={(next) => setPasswordForm({ ...passwordForm, newPassword: next })}
                  required
                  minLength={6}
                  placeholder="Tối thiểu 6 ký tự"
                  shortLength={6}
                  rules={changePasswordRules}
                  messages={vietnamesePasswordStrengthMessages}
                />

                <ConfirmPasswordField
                  id="profileConfirmPassword"
                  label="Xác nhận mật khẩu mới"
                  value={passwordForm.confirmPassword}
                  onChange={(val) => setPasswordForm({ ...passwordForm, confirmPassword: val })}
                  passwordToMatch={passwordForm.newPassword}
                  placeholder="Nhập lại mật khẩu mới vừa gõ"
                  labelClassName="block text-xs font-bold text-stone-700 mb-1.5"
                  inputClassName="w-full text-xs rounded-xl border border-stone-200 px-4 pr-10 py-3 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 bg-stone-50/50"
                />

                <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-[11px] text-stone-600 space-y-1">
                  <p className="font-bold text-stone-800">Quy tắc mật khẩu an toàn:</p>
                  <p>• Độ dài tối thiểu 6 ký tự, khuyến khích kết hợp chữ hoa, chữ thường và chữ số.</p>
                  <p>• Mật khẩu mới không được trùng với mật khẩu đang sử dụng hiện tại.</p>
                  {needsEmailOtp && (
                    <p>• Quản trị viên cần nhập mã OTP 6 số gửi qua email ở bước tiếp theo.</p>
                  )}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={needsEmailOtp ? otpRequesting : passwordLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-5 py-2.5 text-xs font-bold shadow-sm transition-[color,background-color,border-color,box-shadow] cursor-pointer disabled:opacity-50"
                  >
                    {needsEmailOtp ? (
                      <>
                        {otpRequesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                        <span>{otpRequesting ? 'Đang gửi mã OTP...' : 'Gửi mã OTP qua email'}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        <span>{passwordLoading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
