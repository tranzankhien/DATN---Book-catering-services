import { useContext } from 'react';
import { FavoriteContext, type FavoriteContextValue } from '../app/FavoriteContext';

export const useFavorites = (): FavoriteContextValue => {
  return useContext(FavoriteContext);
};
