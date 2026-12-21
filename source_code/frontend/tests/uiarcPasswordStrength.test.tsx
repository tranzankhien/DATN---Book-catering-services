import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  PasswordStrength,
  vietnamesePasswordStrengthMessages,
  createVietnamesePasswordRules,
} from '@/components/arc/password-strength/password-strength';
import { RegisterPage } from '@/pages/RegisterPage';
import { UserProfilePage } from '@/pages/UserProfilePage';
import { LoginPage } from '@/pages/LoginPage';
import { InternalLoginPage } from '@/pages/InternalLoginPage';
import { authService } from '@/services/authService';

const showToastMock = vi.fn();
const registerMock = vi.fn();
const verifyEmailMock = vi.fn();
const refreshProfileMock = vi.fn();

let mockAuthState: any = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    ...mockAuthState,
    register: registerMock,
    verifyEmail: verifyEmailMock,
    refreshProfile: refreshProfileMock,
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

describe('@uiarc/password-strength Vietnamese integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    mockAuthState = {
      user: null,
      isAuthenticated: false,
      isLoading: false,
    };
  });

  it('tracks strength meter levels in Vietnamese and toggles password visibility', () => {
    const onValueChange = vi.fn();
    render(
      <PasswordStrength
        label="Mật khẩu mới *"
        placeholder="Nhập mật khẩu"
        shortLength={8}
        rules={createVietnamesePasswordRules(8)}
        messages={vietnamesePasswordStrengthMessages}
        onValueChange={onValueChange}
      />
    );

    const input = screen.getByPlaceholderText('Nhập mật khẩu') as HTMLInputElement;
    const meter = screen.getByRole('meter', { name: 'Độ mạnh mật khẩu' });
    const toggle = screen.getByRole('button', { name: 'Hiện hoặc ẩn mật khẩu' });

    expect(meter).toHaveAttribute('aria-valuenow', '0');
    expect(meter).toHaveAttribute('aria-valuetext', 'Chưa nhập mật khẩu');
    expect(screen.getByText('Tối thiểu 8 ký tự')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'abc' } });
    expect(meter).toHaveAttribute('aria-valuenow', '1');
    expect(meter).toHaveAttribute('aria-valuetext', 'Quá ngắn');

    fireEvent.change(input, { target: { value: 'StrongPass1' } });
    expect(meter).toHaveAttribute('aria-valuenow', '3');
    expect(meter).toHaveAttribute('aria-valuetext', 'Khá');

    fireEvent.change(input, { target: { value: 'StrongPass1!' } });
    expect(meter).toHaveAttribute('aria-valuenow', '4');
    expect(meter).toHaveAttribute('aria-valuetext', 'Mạnh');

    expect(input.type).toBe('password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggle);
    expect(input.type).toBe('text');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders @uiarc/password-strength inside RegisterPage and UserProfilePage security tab', () => {
    const { unmount } = render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );
    expect(screen.getByRole('meter', { name: 'Độ mạnh mật khẩu' })).toBeInTheDocument();
    expect(screen.getByText('Tối thiểu 8 ký tự')).toBeInTheDocument();
    unmount();

    mockAuthState = {
      user: {
        id: 1,
        fullName: 'Quản trị viên',
        email: 'admin@banquethub.vn',
        role: 'ROLE_ADMIN',
        active: true,
        createdAt: '2026-12-01T08:00:00+07:00',
      },
      isAuthenticated: true,
      isLoading: false,
    };

    render(
      <MemoryRouter>
        <UserProfilePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: /Bảo mật & Đổi mật khẩu/i }));
    expect(screen.getByRole('meter', { name: 'Độ mạnh mật khẩu' })).toBeInTheDocument();
    expect(screen.getByText('Tối thiểu 6 ký tự')).toBeInTheDocument();
  });

  it('enforces 3-step forgot-password OTP verification before showing PasswordStrength and ConfirmPasswordField on LoginPage', async () => {
    const forgotSpy = vi
      .spyOn(authService, 'forgotPassword')
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 404, data: { message: 'Email chưa được đăng ký trong hệ thống.' } },
      })
      .mockResolvedValueOnce('Mã xác thực OTP 6 số đã được gửi tới email khach@banquethub.vn.');
    const verifyOtpSpy = vi
      .spyOn(authService, 'verifyResetOtp')
      .mockResolvedValueOnce('Xác thực mã OTP thành công.');
    const resetSpy = vi
      .spyOn(authService, 'resetPassword')
      .mockResolvedValueOnce('Đặt lại mật khẩu thành công!');

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Quên mật khẩu\?/i }));

    // Step 1: unregistered email shows specific error and stays on step 1
    fireEvent.change(screen.getByLabelText(/Địa chỉ email/i), {
      target: { value: 'missing@banquethub.vn' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã OTP qua email/i }));
    await waitFor(() => {
      expect(screen.getByText(/Email chưa được đăng ký trong hệ thống/i)).toBeInTheDocument();
    });

    // Step 1: registered email advances to Step 2 (OTP only, no password fields yet)
    fireEvent.change(screen.getByLabelText(/Địa chỉ email/i), {
      target: { value: 'khach@banquethub.vn' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã OTP qua email/i }));
    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledTimes(2);
      expect(screen.getByLabelText(/Mã xác thực OTP/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Hiệu lực')).toBeInTheDocument();
    expect(screen.getByText('15:00')).toBeInTheDocument();
    expect(screen.queryByText(/\(6 số\)/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('meter', { name: 'Độ mạnh mật khẩu' })).not.toBeInTheDocument();

    // Step 2: verify OTP advances to Step 3 (PasswordStrength + ConfirmPasswordField)
    fireEvent.change(screen.getByLabelText(/Mã xác thực OTP/i), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xác thực mã OTP/i }));
    await waitFor(() => {
      expect(verifyOtpSpy).toHaveBeenCalledWith({ email: 'khach@banquethub.vn', code: '123456' });
      expect(screen.getByRole('meter', { name: 'Độ mạnh mật khẩu' })).toBeInTheDocument();
    });

    // Step 3: mismatched confirm password blocked, matching succeeds
    fireEvent.change(screen.getByPlaceholderText('Tối thiểu 6 ký tự'), {
      target: { value: 'KhachMoi@123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nhập lại mật khẩu mới'), {
      target: { value: 'KhachKhac@123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận đổi mật khẩu/i }));
    expect(resetSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('Nhập lại mật khẩu mới'), {
      target: { value: 'KhachMoi@123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận đổi mật khẩu/i }));
    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        email: 'khach@banquethub.vn',
        code: '123456',
        newPassword: 'KhachMoi@123',
        confirmPassword: 'KhachMoi@123',
      });
    });
  });

  it('reuses ForgotPasswordFlow 3-step OTP UI on InternalLoginPage without redundant password input on OTP step', async () => {
    const forgotSpy = vi
      .spyOn(authService, 'forgotPassword')
      .mockResolvedValueOnce('Mã xác thực OTP 6 số đã được gửi tới email admin@banquethub.vn.');
    const verifyOtpSpy = vi
      .spyOn(authService, 'verifyResetOtp')
      .mockResolvedValueOnce('Xác thực mã OTP thành công.');
    const resetSpy = vi
      .spyOn(authService, 'resetPassword')
      .mockResolvedValueOnce('Đặt lại mật khẩu thành công!');

    render(
      <MemoryRouter>
        <InternalLoginPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Quên mật khẩu\?/i }));

    fireEvent.change(screen.getByLabelText(/Email công vụ/i), {
      target: { value: 'admin@banquethub.vn' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã OTP qua email/i }));

    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledWith('admin@banquethub.vn');
      expect(screen.getByLabelText(/Mã xác thực OTP/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Hiệu lực')).toBeInTheDocument();
    expect(screen.getByText('15:00')).toBeInTheDocument();
    expect(screen.queryByText(/\(6 số\)/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Tối thiểu 6 ký tự')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Mã xác thực OTP/i), {
      target: { value: '654321' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xác thực mã OTP/i }));

    await waitFor(() => {
      expect(verifyOtpSpy).toHaveBeenCalledWith({ email: 'admin@banquethub.vn', code: '654321' });
      expect(screen.getByRole('meter', { name: 'Độ mạnh mật khẩu' })).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Nhập lại mật khẩu mới')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText('Tối thiểu 6 ký tự'), {
      target: { value: 'AdminNew@123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nhập lại mật khẩu mới'), {
      target: { value: 'AdminNew@123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận đổi mật khẩu/i }));

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        email: 'admin@banquethub.vn',
        code: '654321',
        newPassword: 'AdminNew@123',
        confirmPassword: 'AdminNew@123',
      });
    });
  });
});
