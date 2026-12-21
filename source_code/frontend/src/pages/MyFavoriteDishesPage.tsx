import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Heart,
  Loader2,
  Search,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { favoriteService } from '../services/favoriteService';
import type { FavoriteDishDto } from '../services/types';
import { extractErrorMessage } from '../services/apiClient';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../hooks/useToast';
import { formatVnd } from '../hooks/useFormatters';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusStates';
import { DEFAULT_DISH_IMAGE, handleImageError } from '../lib/imageConstants';

const BUILDER_DRAFT_KEY = 'banquethub_builder_draft';

export const MyFavoriteDishesPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { removeFavorite, refreshFavoriteIds } = useFavorites();

  const [favorites, setFavorites] = useState<FavoriteDishDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [removingDishId, setRemovingDishId] = useState<number | null>(null);

  const [guestsPerTable, setGuestsPerTable] = useState<6 | 10>(6);
  const [keyword, setKeyword] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDishIds, setSelectedDishIds] = useState<Set<number>>(new Set());

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await favoriteService.getFavorites();
      setFavorites(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải danh sách món ăn yêu thích.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  const categories = useMemo(() => {
    const names = new Set<string>();
    for (const item of favorites) {
      if (item.categoryName) names.add(item.categoryName);
    }
    return Array.from(names);
  }, [favorites]);

  const filteredFavorites = useMemo(() => {
    return favorites.filter((item) => {
      if (selectedCategory !== 'ALL' && item.categoryName !== selectedCategory) {
        return false;
      }
      if (keyword.trim()) {
        const kw = keyword.trim().toLowerCase();
        return (
          item.dishName.toLowerCase().includes(kw) ||
          item.dishCode.toLowerCase().includes(kw) ||
          (item.description && item.description.toLowerCase().includes(kw))
        );
      }
      return true;
    });
  }, [favorites, selectedCategory, keyword]);

  const unavailableCount = useMemo(
    () => favorites.filter((item) => !item.available).length,
    [favorites]
  );

  const availableFilteredIds = useMemo(
    () => filteredFavorites.filter((item) => item.available).map((item) => item.dishId),
    [filteredFavorites]
  );

  const getDisplayPrice = (item: FavoriteDishDto) =>
    guestsPerTable === 10
      ? Number(item.effectivePriceTable10 ?? item.price)
      : Number(item.price);

  const handleToggleSelect = (dishId: number) => {
    setSelectedDishIds((prev) => {
      const next = new Set(prev);
      if (next.has(dishId)) next.delete(dishId);
      else next.add(dishId);
      return next;
    });
  };

  const handleToggleSelectAllAvailable = () => {
    if (availableFilteredIds.length === 0) return;
    const allSelected = availableFilteredIds.every((id) => selectedDishIds.has(id));
    setSelectedDishIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        for (const id of availableFilteredIds) next.delete(id);
      } else {
        for (const id of availableFilteredIds) next.add(id);
      }
      return next;
    });
  };

  const pushDishesToMenuBuilder = (dishIdsToAdd: number[]) => {
    if (dishIdsToAdd.length === 0) return;
    try {
      const existing = sessionStorage.getItem(BUILDER_DRAFT_KEY);
      let items: { dishId: number; quantityPerTable: number }[] = [];
      let savedTables = 6;
      if (existing) {
        const parsed = JSON.parse(existing);
        if (Array.isArray(parsed.items)) items = parsed.items;
        if (parsed.tableCount) savedTables = Number(parsed.tableCount) || 6;
      }
      for (const dId of dishIdsToAdd) {
        const found = items.find((it) => it.dishId === dId);
        if (!found) {
          items.push({ dishId: dId, quantityPerTable: 1 });
        }
      }
      sessionStorage.setItem(
        BUILDER_DRAFT_KEY,
        JSON.stringify({
          items,
          tableCount: savedTables,
          guestsPerTable,
          guestCount: savedTables * guestsPerTable,
        })
      );
    } catch {
      // ignore storage errors
    }
    showToast(
      `Đã đưa ${dishIdsToAdd.length} món yêu thích sang bàn tiệc tự phối.`,
      'success'
    );
    navigate('/menu-builder');
  };

  const handleRemove = async (item: FavoriteDishDto) => {
    setRemovingDishId(item.dishId);
    try {
      const ok = await removeFavorite(item.dishId, item.dishName);
      if (ok) {
        setFavorites((prev) => prev.filter((f) => f.dishId !== item.dishId));
        setSelectedDishIds((prev) => {
          const next = new Set(prev);
          next.delete(item.dishId);
          return next;
        });
      } else {
        await favoriteService.removeFavorite(item.dishId);
        setFavorites((prev) => prev.filter((f) => f.dishId !== item.dishId));
        setSelectedDishIds((prev) => {
          const next = new Set(prev);
          next.delete(item.dishId);
          return next;
        });
        await refreshFavoriteIds();
        showToast(`Đã xóa "${item.dishName}" khỏi danh sách yêu thích.`, 'success');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể xóa món khỏi danh sách yêu thích.'), 'error');
    } finally {
      setRemovingDishId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <LoadingState label="Đang tải danh sách món ăn yêu thích của bạn..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <ErrorState message={error} onRetry={loadFavorites} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-up-1">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200/80 pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200/80 px-2.5 py-1 rounded-lg">
            <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
            <span>Bộ sưu tập món tiệc cá nhân</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Danh sách món ăn yêu thích ({favorites.length})
          </h1>
          <p className="text-xs sm:text-sm text-stone-600">
            Lưu trữ các món hợp khẩu vị để so sánh đơn giá bàn 6 hoặc 10 khách và đưa nhanh sang bàn tiệc tự phối.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-1 shadow-2xs">
            {([6, 10] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGuestsPerTable(g)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  guestsPerTable === g
                    ? 'bg-amber-700 text-white'
                    : 'text-stone-600 hover:bg-stone-50'
                }`}
              >
                Bàn {g} khách
              </button>
            ))}
          </div>

          <Link
            to="/dishes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-700 transition-colors shadow-2xs"
          >
            <span>Khám phá thêm món</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Warning banner if any saved dish became HIDDEN / unavailable */}
      {unavailableCount > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            Có <strong>{unavailableCount}</strong> món trong danh sách hiện đang tạm ngừng phục vụ. Các món này không thể đưa vào thực đơn đặt tiệc mới; bạn có thể giữ lại theo dõi hoặc bấm <strong>Bỏ yêu thích</strong> để dọn danh sách.
          </div>
        </div>
      )}

      {favorites.length === 0 ? (
        <EmptyState
          title="Chưa có món ăn yêu thích nào"
          description="Hãy bấm biểu tượng trái tim trên các món ăn bạn ưng ý để lưu lại tại đây và phối thực đơn nhanh hơn."
          action={
            <Link
              to="/dishes"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              <Utensils className="h-3.5 w-3.5" />
              <span>Xem danh mục món tiệc</span>
            </Link>
          }
        />
      ) : (
        <>
          {/* Filter & Batch Action Bar */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm trong danh sách yêu thích theo tên hoặc mã món..."
                  className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-9 py-2 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none"
                />
                {keyword && (
                  <button
                    type="button"
                    onClick={() => setKeyword('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                    aria-label="Xóa từ khóa"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {availableFilteredIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleSelectAllAvailable}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-700 cursor-pointer transition-colors"
                  >
                    <Check className="h-3.5 w-3.5 text-amber-700" />
                    <span>
                      {availableFilteredIds.every((id) => selectedDishIds.has(id))
                        ? 'Bỏ chọn tất cả'
                        : `Chọn tất cả món khả dụng (${availableFilteredIds.length})`}
                    </span>
                  </button>
                )}

                {selectedDishIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => pushDishesToMenuBuilder(Array.from(selectedDishIds))}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer transition-colors"
                  >
                    <Utensils className="h-3.5 w-3.5" />
                    <span>Phối thực đơn từ {selectedDishIds.size} món đã chọn</span>
                  </button>
                )}
              </div>
            </div>

            {categories.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-amber-700 text-white'
                      : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  Tất cả ({favorites.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-amber-700 text-white'
                        : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredFavorites.length === 0 ? (
            <EmptyState
              title="Không tìm thấy món yêu thích phù hợp"
              description="Thử xóa từ khóa hoặc chuyển về tất cả danh mục."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setKeyword('');
                    setSelectedCategory('ALL');
                  }}
                  className="rounded-xl bg-amber-700 hover:bg-amber-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredFavorites.map((item) => {
                const isSelected = selectedDishIds.has(item.dishId);
                const isRemoving = removingDishId === item.dishId;

                return (
                  <article
                    key={item.dishId}
                    className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition-[color,background-color,border-color,box-shadow] shadow-xs ${
                      !item.available
                        ? 'border-stone-200 opacity-85'
                        : isSelected
                        ? 'border-amber-500 ring-2 ring-amber-500/20'
                        : 'border-stone-200/90 hover:border-amber-300 hover:shadow-md'
                    }`}
                  >
                    <div className="relative h-48 bg-stone-100 overflow-hidden">
                      <img
                        src={item.imageUrl || DEFAULT_DISH_IMAGE}
                        alt={item.dishName}
                        onError={handleImageError}
                        className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-500"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">
                              {item.categoryName || 'Món tiệc'}
                            </span>
                            <span className="text-[11px] text-stone-500 tabular-nums">
                              • {item.dishCode}
                            </span>
                          </div>
                          {item.available ? (
                            <Link
                              to={`/dishes/${item.dishId}`}
                              className="block text-base font-bold text-stone-900 hover:text-amber-800 transition-colors line-clamp-1"
                            >
                              {item.dishName}
                            </Link>
                          ) : (
                            <h2 className="text-base font-bold text-stone-700 line-clamp-1">
                              {item.dishName}
                            </h2>
                          )}
                        </div>

                        {item.available && (
                          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none shrink-0 text-xs font-medium text-stone-600">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(item.dishId)}
                              aria-label={`Chọn món ${item.dishName}`}
                              className="h-4 w-4 rounded border-stone-300 text-amber-700 focus:ring-amber-600 cursor-pointer"
                            />
                          </label>
                        )}
                      </div>

                      {!item.available && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
                          <span>{item.warningMessage || 'Món ăn hiện đang tạm ngừng phục vụ.'}</span>
                        </div>
                      )}

                      {item.available && (
                        <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed flex-1">
                          {item.description || 'Món ăn tiệc chuẩn định lượng cho bàn 6 và 10 khách.'}
                        </p>
                      )}

                      <div className="pt-3.5 border-t border-stone-100 flex items-center justify-between gap-2 mt-auto">
                        <div>
                          <span className="block text-xs text-stone-500">
                            Giá / 01 phần (Bàn {guestsPerTable} khách)
                          </span>
                          <span className="text-base font-bold text-stone-900 tabular-nums">
                            {formatVnd(getDisplayPrice(item))}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleRemove(item)}
                            disabled={isRemoving}
                            aria-label={`Bỏ yêu thích ${item.dishName}`}
                            title="Bỏ khỏi danh sách yêu thích"
                            className="inline-flex items-center justify-center h-8.5 px-2.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {isRemoving ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            <span className="ml-1">Bỏ thích</span>
                          </button>

                          {item.available && (
                            <button
                              type="button"
                              onClick={() => pushDishesToMenuBuilder([item.dishId])}
                              className="inline-flex items-center gap-1 h-8.5 px-3 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                            >
                              <Utensils className="h-3.5 w-3.5" />
                              <span>Đưa vào tự phối</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
