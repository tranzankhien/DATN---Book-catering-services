import { apiClient } from './apiClient';
import type {
  ApiResponse,
  BookingAvailabilityResponse,
  BookingSettingsDto,
  UpdateBookingSettingsRequest,
} from './types';

export const bookingSettingsService = {
  async getAdminBookingSettings(): Promise<BookingSettingsDto> {
    const res = await apiClient.get<ApiResponse<BookingSettingsDto>>('/admin/booking-settings');
    return res.data.data;
  },

  async updateAdminBookingSettings(payload: UpdateBookingSettingsRequest): Promise<BookingSettingsDto> {
    const res = await apiClient.put<ApiResponse<BookingSettingsDto>>('/admin/booking-settings', payload);
    return res.data.data;
  },

  async getPublicBookingSettings(): Promise<BookingSettingsDto> {
    const res = await apiClient.get<ApiResponse<BookingSettingsDto>>('/orders/booking-settings');
    return res.data.data;
  },

  async getBookingAvailability(date: string): Promise<BookingAvailabilityResponse> {
    const res = await apiClient.get<ApiResponse<BookingAvailabilityResponse>>('/orders/booking-availability', {
      params: { date },
    });
    return res.data.data;
  },
};
