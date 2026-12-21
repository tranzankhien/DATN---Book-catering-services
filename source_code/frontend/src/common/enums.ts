import type { Role } from '../services/types';

export enum UserRole {
  USER = 'ROLE_USER',
  EMPLOYEE = 'ROLE_EMPLOYEE',
  ADMIN = 'ROLE_ADMIN',
}

export enum SecurityOtpStep {
  FORM = 'FORM',
  VERIFY_OTP = 'VERIFY_OTP',
}

export enum OtpTiming {
  VALIDITY_MINUTES = 15,
  RESEND_COOLDOWN_SECONDS = 60,
}

export enum LoginAuthMode {
  LOGIN = 'LOGIN',
  FORGOT = 'FORGOT',
  VERIFY_OTP = 'VERIFY_OTP',
  RESET = 'RESET',
}

export enum SecurityMessage {
  FULL_NAME_REQUIRED = 'Họ và tên không được để trống.',
  INVALID_PHONE = 'Số điện thoại không đúng định dạng Việt Nam, gồm 10-11 số.',
  PROFILE_UPDATE_SUCCESS = 'Đã cập nhật thông tin cá nhân thành công!',
  PROFILE_UPDATE_ERROR = 'Không thể cập nhật thông tin cá nhân.',
  CURRENT_PASSWORD_REQUIRED = 'Vui lòng nhập mật khẩu hiện tại.',
  INVALID_PASSWORD_FORMAT = 'Mật khẩu mới phải có ít nhất 6 ký tự và không chứa khoảng trắng ở đầu hoặc cuối.',
  CONFIRM_PASSWORD_MISMATCH = 'Xác nhận mật khẩu mới không khớp.',
  NEW_PASSWORD_SAME_AS_CURRENT = 'Mật khẩu mới không được trùng với mật khẩu hiện tại.',
  OTP_REQUEST_ERROR = 'Không thể gửi mã OTP. Vui lòng kiểm tra lại mật khẩu hiện tại.',
  OTP_INVALID_FORMAT = 'Vui lòng nhập đúng mã OTP gồm 6 chữ số.',
  CHANGE_PASSWORD_SUCCESS = 'Đổi mật khẩu thành công! Vui lòng ghi nhớ mật khẩu mới.',
  CHANGE_PASSWORD_ERROR = 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại.',
  ADMIN_CHANGE_PASSWORD_ERROR = 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mã OTP hoặc mật khẩu hiện tại.',
  FORBIDDEN_TITLE = 'Truy Cập Bị Từ Chối (403)',
  FORBIDDEN_DESCRIPTION = 'không có quyền truy cập phân hệ quản trị này theo ma trận phân quyền.',
  FORGOT_EMAIL_REQUIRED = 'Vui lòng nhập địa chỉ email của bạn.',
  FORGOT_REQUEST_ERROR = 'Không thể gửi yêu cầu đặt lại mật khẩu.',
  VERIFY_OTP_ERROR = 'Mã xác thực OTP không hợp lệ hoặc đã hết hạn.',
  RESET_PASSWORD_ERROR = 'Không thể đặt lại mật khẩu.',
}

export const ROLE_META: Record<
  UserRole,
  {
    label: string;
    badgeLabel: string;
    requiresPasswordChangeOtp: boolean;
  }
> = {
  [UserRole.ADMIN]: {
    label: 'Quản trị viên',
    badgeLabel: 'Quản trị viên',
    requiresPasswordChangeOtp: true,
  },
  [UserRole.EMPLOYEE]: {
    label: 'Nhân viên điều phối',
    badgeLabel: 'Nhân sự điều phối / Bếp',
    requiresPasswordChangeOtp: false,
  },
  [UserRole.USER]: {
    label: 'Khách hàng thành viên',
    badgeLabel: 'Khách hàng thành viên',
    requiresPasswordChangeOtp: false,
  },
};

export const ALL_USER_ROLES: UserRole[] = [
  UserRole.USER,
  UserRole.EMPLOYEE,
  UserRole.ADMIN,
];

export const INTERNAL_ROLES: UserRole[] = [
  UserRole.EMPLOYEE,
  UserRole.ADMIN,
];

export function requiresChangePasswordOtp(role?: Role | null): boolean {
  if (!role) return false;
  return ROLE_META[role as UserRole]?.requiresPasswordChangeOtp ?? false;
}

export function getRoleMeta(role?: Role | null) {
  if (!role) return ROLE_META[UserRole.USER];
  return ROLE_META[role as UserRole] ?? ROLE_META[UserRole.USER];
}

export function formatOtpSentToast(email?: string | null): string {
  const target = email || 'của bạn';
  return `Mã OTP đã được gửi tới email ${target}.`;
}
