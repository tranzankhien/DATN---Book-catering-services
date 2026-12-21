import React from 'react';
import { Heart, Loader2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useFavorites } from '../../hooks/useFavorites';
import { useToast } from '../../hooks/useToast';

interface FavoriteDishButtonProps {
  dishId: number;
  dishName?: string;
  variant?: 'icon' | 'button';
  className?: string;
}

export const FavoriteDishButton: React.FC<FavoriteDishButtonProps> = ({
  dishId,
  dishName,
  variant = 'icon',
  className = '',
}) => {
  const { user, isAuthenticated } = useAuth();
  const { isFavorite, isToggling, toggleFavorite } = useFavorites();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Internal operational accounts (ROLE_ADMIN / ROLE_EMPLOYEE) do not use customer favorites
  if (isAuthenticated && user && user.role !== 'ROLE_USER') {
    return null;
  }

  const active = isFavorite(dishId);
  const busy = isToggling(dishId);
  const ariaLabel = active
    ? `Bỏ ${dishName || 'món ăn'} khỏi danh sách yêu thích`
    : `Thêm ${dishName || 'món ăn'} vào danh sách yêu thích`;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated || !user) {
      showToast('Vui lòng đăng nhập tài khoản khách hàng để lưu món ăn yêu thích.', 'info');
      navigate('/login', { state: { from: location } });
      return;
    }

    void toggleFavorite(dishId, dishName);
  };

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-label={ariaLabel}
        aria-pressed={active}
        className={`inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border text-xs font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-60 ${
          active
            ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
            : 'border-stone-200 bg-white text-stone-700 hover:border-rose-200 hover:bg-rose-50/50 hover:text-rose-700'
        } ${className}`}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin text-rose-600" />
        ) : (
          <Heart className={`h-4 w-4 ${active ? 'fill-rose-600 text-rose-600' : 'text-stone-500'}`} />
        )}
        <span>{active ? 'Đã yêu thích' : 'Yêu thích'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-label={ariaLabel}
      aria-pressed={active}
      title={ariaLabel}
      className={`inline-flex items-center justify-center h-8.5 w-8.5 rounded-xl border transition-colors cursor-pointer shadow-2xs shrink-0 disabled:opacity-60 ${
        active
          ? 'border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100'
          : 'border-stone-200 bg-white text-stone-500 hover:border-rose-200 hover:bg-rose-50/50 hover:text-rose-600'
      } ${className}`}
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Heart className={`h-3.5 w-3.5 ${active ? 'fill-rose-600 text-rose-600' : ''}`} />
      )}
    </button>
  );
};
