import { apiClient } from './apiClient';
import type { ApiResponse, AuthResponse, UserDto, VerifyEmailPayload, ResendVerificationPayload } from './types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', payload);
    return res.data.data;
  },

  async verifyEmail(payload: VerifyEmailPayload): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/verify-email', payload);
    return res.data.data;
  },

  async resendVerification(payload: ResendVerificationPayload): Promise<{ email: string; message: string }> {
    const res = await apiClient.post<ApiResponse<void>>('/auth/resend-verification', payload);
    return { email: payload.email, message: res.data.message };
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', payload);
    return res.data.data;
  },

  async loginCustomer(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/customer/login', payload);
    return res.data.data;
  },

  async loginInternal(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/internal/login', payload);
    return res.data.data;
  },

  async getCurrentUser(): Promise<UserDto> {
    const res = await apiClient.get<ApiResponse<UserDto>>('/auth/me');
    return res.data.data;
  },

  async forgotPassword(email: string): Promise<string> {
    const res = await apiClient.post<ApiResponse<void>>('/auth/forgot-password', { email });
    return res.data.message;
  },

  async verifyResetOtp(payload: { email: string; code: string }): Promise<string> {
    const res = await apiClient.post<ApiResponse<void>>('/auth/verify-reset-otp', payload);
    return res.data.message;
  },

  async resetPassword(payload: {
    email: string;
    code: string;
    newPassword: string;
    confirmPassword?: string;
  }): Promise<string> {
    const res = await apiClient.post<ApiResponse<void>>('/auth/reset-password', payload);
    return res.data.message;
  },
};
