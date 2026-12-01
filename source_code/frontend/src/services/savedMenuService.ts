import { apiClient } from './apiClient';
import type { ApiResponse, SavedMenuResponse, UpsertSavedMenuRequest } from './types';

export const savedMenuService = {
  async listSavedMenus(): Promise<SavedMenuResponse[]> {
    const res = await apiClient.get<ApiResponse<SavedMenuResponse[]>>('/customer/saved-menus');
    return res.data.data;
  },

  async getSavedMenu(id: number): Promise<SavedMenuResponse> {
    const res = await apiClient.get<ApiResponse<SavedMenuResponse>>(`/customer/saved-menus/${id}`);
    return res.data.data;
  },

  async createSavedMenu(payload: UpsertSavedMenuRequest): Promise<SavedMenuResponse> {
    const res = await apiClient.post<ApiResponse<SavedMenuResponse>>('/customer/saved-menus', payload);
    return res.data.data;
  },

  async updateSavedMenu(id: number, payload: UpsertSavedMenuRequest): Promise<SavedMenuResponse> {
    const res = await apiClient.put<ApiResponse<SavedMenuResponse>>(`/customer/saved-menus/${id}`, payload);
    return res.data.data;
  },

  async deleteSavedMenu(id: number): Promise<void> {
    await apiClient.delete(`/customer/saved-menus/${id}`);
  },
};
