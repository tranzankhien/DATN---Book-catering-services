import { apiClient } from './apiClient';
import type { ApiResponse, FavoriteDishDto, FavoriteToggleResponseDto } from './types';

export const favoriteService = {
  async getFavorites(): Promise<FavoriteDishDto[]> {
    const res = await apiClient.get<ApiResponse<FavoriteDishDto[]>>('/customer/favorites');
    return res.data.data;
  },

  async getFavoriteIds(): Promise<number[]> {
    const res = await apiClient.get<ApiResponse<number[]>>('/customer/favorites/ids');
    return res.data.data;
  },

  async addFavorite(dishId: number): Promise<FavoriteDishDto> {
    const res = await apiClient.post<ApiResponse<FavoriteDishDto>>(`/customer/favorites/${dishId}`);
    return res.data.data;
  },

  async toggleFavorite(dishId: number): Promise<FavoriteToggleResponseDto> {
    const res = await apiClient.post<ApiResponse<FavoriteToggleResponseDto>>(
      `/customer/favorites/${dishId}/toggle`
    );
    return res.data.data;
  },

  async removeFavorite(dishId: number): Promise<void> {
    await apiClient.delete(`/customer/favorites/${dishId}`);
  },
};
