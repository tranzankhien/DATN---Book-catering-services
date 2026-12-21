import { apiClient } from './apiClient';
import type { ApiResponse, IngredientDto } from './types';

export type StockExportRequestStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'ISSUED_FULL'
  | 'ISSUED_SHORT'
  | 'CONFIRMED_FULL'
  | 'CONFIRMED_SHORT'
  | 'REJECTED'
  | 'CANCELLED';

export interface StockExportItemDto {
  id: number;
  ingredientId: number;
  ingredientCode: string;
  ingredientName: string;
  unit: string;
  requestedQuantity: number;
  issuedQuantity: number;
  remainingQuantity: number;
  currentStock: number;
  note?: string | null;
}

export interface StockExportBatchItemDto {
  id: number;
  ingredientId: number;
  ingredientCode: string;
  ingredientName: string;
  unit: string;
  quantity: number;
  unitCostSnapshot?: number | null;
}

export interface StockExportBatchDto {
  id: number;
  batchNo: number;
  handedOverTo: string;
  note?: string | null;
  issuedByName?: string | null;
  issuedAt: string;
  items: StockExportBatchItemDto[];
}

export interface StockExportRequestDto {
  id: number;
  code: string;
  orderId?: number | null;
  orderCodeSnapshot?: string | null;
  recipientUserId?: number | null;
  recipientName: string;
  recipientRole?: string | null;
  purpose: string;
  neededAt: string;
  status: StockExportRequestStatus;
  exportBatchCount: number;
  adminFulfillmentNote?: string | null;
  shortageReason?: string | null;
  requestedByName?: string | null;
  completedByName?: string | null;
  completedAt?: string | null;
  employeeConfirmedStatus?: string | null;
  employeeConfirmNote?: string | null;
  employeeConfirmedByName?: string | null;
  employeeConfirmedAt?: string | null;
  rejectedReason?: string | null;
  createdAt: string;
  updatedAt: string;
  items: StockExportItemDto[];
  batches: StockExportBatchDto[];
}

export interface EligibleExportOrderItemDto {
  ingredientId: number;
  ingredientCode: string;
  ingredientName: string;
  unit: string;
  reservedQuantity: number;
  consumedQuantity: number;
  remainingQuantity: number;
}

export interface EligibleOrderForExportDto {
  orderId: number;
  orderCode: string;
  customerName: string;
  tableCount: number;
  eventLocation: string;
  eventDateTime: string;
  setupDateTime?: string | null;
  hasActiveExportRequest: boolean;
  items: EligibleExportOrderItemDto[];
}

export interface CreateStockExportPayload {
  orderId?: number | null;
  recipientUserId?: number | null;
  recipientName: string;
  recipientRole?: string;
  purpose: string;
  neededAt: string;
  items: Array<{
    ingredientId: number;
    requestedQuantity: number;
    note?: string;
  }>;
}

export interface IssueStockExportBatchPayload {
  handedOverTo: string;
  note?: string;
  finalizeAfterBatch?: boolean;
  shortageReason?: string;
  items: Array<{
    ingredientId: number;
    quantity: number;
  }>;
}

export interface CompleteStockExportPayload {
  fulfillmentNote?: string;
  shortageReason?: string;
  rejectReason?: string;
}

export interface EmployeeConfirmStockExportPayload {
  confirmedStatus: 'CONFIRMED_FULL' | 'CONFIRMED_SHORT';
  confirmNote?: string;
}

export const stockExportService = {
  async getActiveIngredients(): Promise<IngredientDto[]> {
    const res = await apiClient.get<ApiResponse<IngredientDto[]>>('/inventory/export-requests/ingredients');
    return res.data.data;
  },

  async getEligibleOrders(): Promise<EligibleOrderForExportDto[]> {
    const res = await apiClient.get<ApiResponse<EligibleOrderForExportDto[]>>(
      '/inventory/export-requests/eligible-orders'
    );
    return res.data.data;
  },

  async listRequests(params?: {
    status?: StockExportRequestStatus | '';
    keyword?: string;
  }): Promise<StockExportRequestDto[]> {
    const cleanParams: Record<string, string> = {};
    if (params?.status) cleanParams.status = params.status;
    if (params?.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
    const res = await apiClient.get<ApiResponse<StockExportRequestDto[]>>('/inventory/export-requests', {
      params: cleanParams,
    });
    return res.data.data;
  },

  async getById(id: number): Promise<StockExportRequestDto> {
    const res = await apiClient.get<ApiResponse<StockExportRequestDto>>(`/inventory/export-requests/${id}`);
    return res.data.data;
  },

  async createRequest(payload: CreateStockExportPayload): Promise<StockExportRequestDto> {
    const res = await apiClient.post<ApiResponse<StockExportRequestDto>>('/inventory/export-requests', payload);
    return res.data.data;
  },

  async confirmReceipt(
    id: number,
    payload: EmployeeConfirmStockExportPayload
  ): Promise<StockExportRequestDto> {
    const res = await apiClient.post<ApiResponse<StockExportRequestDto>>(
      `/inventory/export-requests/${id}/confirm-receipt`,
      payload
    );
    return res.data.data;
  },

  async issueBatch(id: number, payload: IssueStockExportBatchPayload): Promise<StockExportRequestDto> {
    const res = await apiClient.post<ApiResponse<StockExportRequestDto>>(
      `/admin/inventory/export-requests/${id}/batches`,
      payload
    );
    return res.data.data;
  },

  async completeIssuance(id: number, payload: CompleteStockExportPayload): Promise<StockExportRequestDto> {
    const res = await apiClient.post<ApiResponse<StockExportRequestDto>>(
      `/admin/inventory/export-requests/${id}/complete`,
      payload
    );
    return res.data.data;
  },

  async rejectRequest(id: number, rejectReason: string): Promise<StockExportRequestDto> {
    const res = await apiClient.post<ApiResponse<StockExportRequestDto>>(
      `/admin/inventory/export-requests/${id}/reject`,
      { rejectReason }
    );
    return res.data.data;
  },
};
