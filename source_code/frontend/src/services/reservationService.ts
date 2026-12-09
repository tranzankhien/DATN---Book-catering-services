import { apiClient } from './apiClient';
import type {
  ApiResponse,
  ReservationStatus,
  StockAvailabilityDto,
  StockReceiptDto,
  StockReservationDto,
  WeeklyPurchaseSchedulePayload,
} from './types';
import type { PageResponse } from './menuService';

export const reservationService = {
  async getReservations(params?: {
    keyword?: string;
    status?: ReservationStatus;
    weekStart?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<StockReservationDto>> {
    const res = await apiClient.get<ApiResponse<PageResponse<StockReservationDto>>>(
      '/admin/inventory/reservations',
      { params }
    );
    return res.data.data;
  },

  async getAvailability(weekStart?: string): Promise<StockAvailabilityDto[]> {
    const res = await apiClient.get<ApiResponse<StockAvailabilityDto[]>>(
      '/admin/inventory/availability',
      { params: weekStart ? { weekStart } : undefined }
    );
    return res.data.data;
  },

  async schedulePurchase(payload: WeeklyPurchaseSchedulePayload): Promise<StockReceiptDto> {
    const res = await apiClient.post<ApiResponse<StockReceiptDto>>(
      '/admin/inventory/reservations/schedule-purchase',
      payload
    );
    return res.data.data;
  },
};
