import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';
import { favoriteService } from '../services/favoriteService';

export interface FavoriteContextValue {
  favoriteIds: Set<number>;
  favoritesCount: number;
  isLoadingFavorites: boolean;
  isFavorite: (dishId: number) => boolean;
  isToggling: (dishId: number) => boolean;
  toggleFavorite: (dishId: number, dishName?: string) => Promise<boolean | null>;
  removeFavorite: (dishId: number, dishName?: string) => Promise<boolean>;
  refreshFavoriteIds: () => Promise<void>;
}

const EMPTY_SET = new Set<number>();

export const DEFAULT_FAVORITE_CONTEXT: FavoriteContextValue = {
  favoriteIds: EMPTY_SET,
  favoritesCount: 0,
  isLoadingFavorites: false,
  isFavorite: () => false,
  isToggling: () => false,
  toggleFavorite: async () => null,
  removeFavorite: async () => false,
  refreshFavoriteIds: async () => {},
};

export const FavoriteContext = createContext<FavoriteContextValue>(DEFAULT_FAVORITE_CONTEXT);

export const FavoriteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(EMPTY_SET);
  const [togglingIds, setTogglingIds] = useState<Set<number>>(EMPTY_SET);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState<boolean>(false);
  const loadSeqRef = useRef<number>(0);

  const isCustomer = isAuthenticated && user?.role === 'ROLE_USER';

  const refreshFavoriteIds = useCallback(async () => {
    if (!isCustomer) {
      loadSeqRef.current += 1;
      setFavoriteIds(EMPTY_SET);
      setIsLoadingFavorites(false);
      return;
    }
    const seq = ++loadSeqRef.current;
    setIsLoadingFavorites(true);
    try {
      const ids = await favoriteService.getFavoriteIds();
      if (loadSeqRef.current !== seq) return;
      setFavoriteIds(new Set(ids));
    } catch {
      if (loadSeqRef.current !== seq) return;
    } finally {
      if (loadSeqRef.current === seq) {
        setIsLoadingFavorites(false);
      }
    }
  }, [isCustomer]);

  useEffect(() => {
    void refreshFavoriteIds();
  }, [refreshFavoriteIds, user?.id]);

  const isFavorite = useCallback((dishId: number) => favoriteIds.has(dishId), [favoriteIds]);
  const isToggling = useCallback((dishId: number) => togglingIds.has(dishId), [togglingIds]);

  const toggleFavorite = useCallback(
    async (dishId: number, dishName?: string): Promise<boolean | null> => {
      if (!isCustomer) {
        return null;
      }
      if (togglingIds.has(dishId)) {
        return favoriteIds.has(dishId);
      }

      const wasFavorited = favoriteIds.has(dishId);
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.add(dishId);
        return next;
      });
      // Optimistic UI update
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (wasFavorited) next.delete(dishId);
        else next.add(dishId);
        return next;
      });

      try {
        const result = await favoriteService.toggleFavorite(dishId);
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          if (result.favorited) next.add(dishId);
          else next.delete(dishId);
          return next;
        });
        const label = dishName ? `"${dishName}"` : 'món ăn';
        showToast(
          result.favorited
            ? `Đã lưu ${label} vào danh sách yêu thích.`
            : `Đã bỏ ${label} khỏi danh sách yêu thích.`,
          'success'
        );
        return result.favorited;
      } catch (err) {
        // Rollback optimistic update on failure
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          if (wasFavorited) next.add(dishId);
          else next.delete(dishId);
          return next;
        });
        showToast(extractErrorMessage(err, 'Không thể cập nhật món yêu thích.'), 'error');
        return wasFavorited;
      } finally {
        setTogglingIds((prev) => {
          const next = new Set(prev);
          next.delete(dishId);
          return next;
        });
      }
    },
    [isCustomer, togglingIds, favoriteIds, showToast]
  );

  const removeFavorite = useCallback(
    async (dishId: number, dishName?: string): Promise<boolean> => {
      if (!isCustomer) return false;
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.add(dishId);
        return next;
      });
      try {
        await favoriteService.removeFavorite(dishId);
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          next.delete(dishId);
          return next;
        });
        const label = dishName ? `"${dishName}"` : 'món ăn';
        showToast(`Đã xóa ${label} khỏi danh sách yêu thích.`, 'success');
        return true;
      } catch (err) {
        showToast(extractErrorMessage(err, 'Không thể xóa món yêu thích.'), 'error');
        return false;
      } finally {
        setTogglingIds((prev) => {
          const next = new Set(prev);
          next.delete(dishId);
          return next;
        });
      }
    },
    [isCustomer, showToast]
  );

  const value = useMemo<FavoriteContextValue>(
    () => ({
      favoriteIds,
      favoritesCount: favoriteIds.size,
      isLoadingFavorites,
      isFavorite,
      isToggling,
      toggleFavorite,
      removeFavorite,
      refreshFavoriteIds,
    }),
    [
      favoriteIds,
      isLoadingFavorites,
      isFavorite,
      isToggling,
      toggleFavorite,
      removeFavorite,
      refreshFavoriteIds,
    ]
  );

  return <FavoriteContext.Provider value={value}>{children}</FavoriteContext.Provider>;
};
