import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Scale,
  Utensils,
  Layers,
  Users,
  Calculator,
  Check,
  ShieldCheck,
  ChefHat,
  Sparkles,
  AlertCircle,
  Maximize2,
  X,
} from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { extractErrorMessage } from '../services/apiClient';
import type { DishDetailDto } from '../services/types';
import { formatDateTimeVn, formatQuantity, formatVnd } from '../hooks/useFormatters';
import { DishStatusBadge, ErrorState, LoadingState } from '../components/StatusStates';
import { DEFAULT_DISH_IMAGE, handleImageError } from '../lib/imageConstants';
import { FavoriteDishButton } from '../components/dishes/FavoriteDishButton';

export const DishDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [dish, setDish] = useState<DishDetailDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Tính lượng tiêu hao = Số bàn × Số phần/bàn × Định lượng 01 phần (bàn 6 = 1.0x, bàn 10 = co giãn %)
  const [portionsPerTable, setPortionsPerTable] = useState<number>(1);
  const [tableCount, setTableCount] = useState<number>(6);
  const [guestsPerTable, setGuestsPerTable] = useState<6 | 10>(6);
  const [isImageFullscreen, setIsImageFullscreen] = useState<boolean>(false);

  useEffect(() => {
    if (!isImageFullscreen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setIsImageFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isImageFullscreen]);

  const handleAddToMenuBuilder = () => {
    if (!dish) return;
    try {
      const STORAGE_KEY = 'banquethub_builder_draft';
      const existing = sessionStorage.getItem(STORAGE_KEY);
      let items: { dishId: number; quantityPerTable: number }[] = [];
      let savedTables = tableCount;
      if (existing) {
        const parsed = JSON.parse(existing);
        if (Array.isArray(parsed.items)) items = parsed.items;
        if (parsed.tableCount) savedTables = parsed.tableCount;
      }
      const found = items.find((it) => it.dishId === dish.id);
      if (found) {
        found.quantityPerTable += portionsPerTable;
      } else {
        items.push({ dishId: dish.id, quantityPerTable: portionsPerTable });
      }
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          items,
          tableCount: savedTables,
          guestsPerTable,
          guestCount: savedTables * guestsPerTable,
        })
      );
    } catch {
      // ignore
    }
    navigate('/menu-builder');
  };

  const latestRequestIdRef = useRef<number>(0);

  const loadDishDetail = useCallback(async () => {
    const requestId = ++latestRequestIdRef.current;
    if (!id || Number.isNaN(Number(id))) {
      setError('Mã món ăn không hợp lệ');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await catalogService.getPublicDishDetail(Number(id));
      if (requestId !== latestRequestIdRef.current) {
        return;
      }
      setDish(data);
    } catch (err) {
      if (requestId !== latestRequestIdRef.current) {
        return;
      }
      setError(extractErrorMessage(err));
    } finally {
      if (requestId === latestRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    void loadDishDetail();
    return () => {
      latestRequestIdRef.current += 1;
    };
  }, [loadDishDetail]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <LoadingState label="Đang tải chi tiết món ăn và bảng định lượng công thức..." />
      </div>
    );
  }

  if (error || !dish) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-4">
        <Link
          to="/dishes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại danh sách món ăn</span>
        </Link>
        <ErrorState message={error || 'Không tìm thấy món ăn'} onRetry={loadDishDetail} />
      </div>
    );
  }

  const totalPortions = Math.max(1, portionsPerTable) * Math.max(1, tableCount);
  const portionScalePct = Number(dish.table10PortionIncreasePercent ?? 60);
  const portionMultiplier = guestsPerTable === 10 ? 1 + portionScalePct / 100 : 1;
  const activeUnitPrice =
    guestsPerTable === 10 ? Number(dish.effectivePriceTable10 ?? dish.price) : Number(dish.price);
  const totalDishCost = activeUnitPrice * totalPortions;
  const estimatedGuests = tableCount * guestsPerTable;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-up-1">
      {/* Top Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 font-medium">
        <Link to="/" className="hover:text-stone-900 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <Link to="/dishes" className="hover:text-stone-900 transition-colors">
          Thực đơn món tiệc
        </Link>
        <span>/</span>
        <span className="text-stone-400">{dish.categoryName}</span>
        <span>/</span>
        <span className="font-semibold text-stone-900 truncate max-w-xs">{dish.name}</span>
      </nav>

      {/* Main Showcase Card - Balanced Proportions & Full Width Utilization */}
      <div className="rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-8 lg:p-8 shadow-xs overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left: Culinary Showcase Image (Clickable for Fullscreen Lightbox) */}
          <button
            type="button"
            onClick={() => setIsImageFullscreen(true)}
            aria-label={`Xem ảnh món ${dish.name} toàn màn hình`}
            title="Bấm chuột để xem ảnh món ăn toàn màn hình"
            className="lg:col-span-5 xl:col-span-4 relative h-64 sm:h-72 lg:h-[280px] w-full rounded-2xl overflow-hidden shadow-xs border border-stone-200/80 bg-stone-100 group cursor-zoom-in text-left focus:outline-none focus:ring-2 focus:ring-amber-600"
          >
            <img
              src={dish.imageUrl || DEFAULT_DISH_IMAGE}
              alt={dish.name}
              onError={handleImageError}
              decoding="async"
              className="h-full w-full object-cover object-center block transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/35 via-transparent to-transparent pointer-events-none" />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-stone-950/75 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-xs border border-white/15 opacity-90 group-hover:opacity-100 group-hover:bg-stone-950/90 transition-all">
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Xem toàn màn hình</span>
            </span>
          </button>

          {/* Right: Dish Information & Actions */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-stone-500 tabular-nums">
                {dish.code}
              </span>
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-lg">
                {dish.categoryName}
              </span>
              <DishStatusBadge status={dish.status} />
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight leading-tight">
              {dish.name}
            </h1>

            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
              {dish.description ||
                'Món ăn chế biến theo quy chuẩn ẩm thực yến tiệc truyền thống Việt Nam, hương vị thanh tao và nguyên liệu tươi mới.'}
            </p>

            {/* Clean Specifications Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-1">
                {([6, 10] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGuestsPerTable(g)}
                    className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                      guestsPerTable === g
                        ? 'bg-amber-700 text-white'
                        : 'text-stone-600 hover:bg-white'
                    }`}
                  >
                    Bàn {g} khách {g === 10 ? `(+${portionScalePct}% ĐL)` : '(Chuẩn 100%)'}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-700">
                <Layers className="h-3.5 w-3.5 text-amber-700" />
                <span>Công thức: <strong className="tabular-nums">{dish.recipeItems.length} nguyên liệu</strong></span>
              </div>
            </div>

            {/* Price & Primary Actions Bar */}
            <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-stone-100">
              <div>
                <span className="text-xs text-stone-500 font-medium block">
                  Đơn giá niêm yết (01 phần / Bàn {guestsPerTable} khách)
                </span>
                <p className="text-2xl sm:text-3xl font-bold text-amber-900 tracking-tight mt-0.5 tabular-nums">
                  {formatVnd(activeUnitPrice)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAddToMenuBuilder}
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Utensils className="h-4 w-4" />
                  <span>Đưa vào bàn tiệc tự phối</span>
                </button>

                <FavoriteDishButton dishId={dish.id} dishName={dish.name} variant="button" />

                <a
                  href="#recipe-section"
                  className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shadow-2xs transition-colors"
                >
                  <Scale className="h-4 w-4 text-stone-500" />
                  <span>Bảng định lượng tiêu hao ↓</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CULINARY SPECIFICATIONS & BANQUET OCCASIONS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Hương vị & Quy chuẩn phục vụ */}
        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs space-y-3.5">
          <div className="flex items-center gap-2 text-stone-900 font-bold text-sm border-b border-stone-100 pb-2.5">
            <ChefHat className="h-4 w-4 text-amber-700" />
            <span>Quy chuẩn & Phong cách phục vụ</span>
          </div>
          <div className="space-y-2.5 text-xs text-stone-600">
            <div className="flex items-start justify-between gap-2">
              <span className="text-stone-400">Vị trí mâm tiệc:</span>
              <span className="font-semibold text-stone-800 text-right">{dish.categoryName || 'Món chính'}</span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-stone-400">Nhiệt độ phục vụ:</span>
              <span className="font-semibold text-stone-800 text-right">
                {dish.categoryName?.includes('Khai vị') || dish.categoryName?.includes('Tráng miệng') ? '8°C - 15°C (Mát giòn)' : '65°C - 75°C (Nóng sốt)'}
              </span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-stone-400">Thời gian chuẩn bị bếp:</span>
              <span className="font-semibold text-stone-800 text-right">15 - 20 phút trước giờ tiệc</span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-stone-400">Khẩu phần đề xuất:</span>
              <span className="font-semibold text-stone-800 text-right">1 phần dùng cho {guestsPerTable} khách/bàn</span>
            </div>
          </div>
        </div>

        {/* Card 2: Dịp tiệc phù hợp */}
        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs space-y-3.5">
          <div className="flex items-center gap-2 text-stone-900 font-bold text-sm border-b border-stone-100 pb-2.5">
            <Sparkles className="h-4 w-4 text-amber-700" />
            <span>Phù hợp với các dịp tiệc</span>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200/70 font-medium">
              Tiệc Cưới & Báo Hỷ
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200/70 font-medium">
              Hội Nghị & Gala Doanh Nghiệp
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/70 font-medium">
              Sinh Nhật & Thôi Nôi
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/70 font-medium">
              Yến Tiệc Gia Đình
            </span>
          </div>
          <p className="text-[11px] text-stone-500 pt-1 leading-relaxed">
            Hương vị được cân đối hài hòa, phù hợp với mọi độ tuổi và khẩu vị vùng miền.
          </p>
        </div>

        {/* Card 3: Thông tin dinh dưỡng & Lưu ý dị ứng */}
        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs space-y-3.5">
          <div className="flex items-center gap-2 text-stone-900 font-bold text-sm border-b border-stone-100 pb-2.5">
            <AlertCircle className="h-4 w-4 text-amber-700" />
            <span>Lưu ý thực khách & Dị ứng</span>
          </div>
          <div className="space-y-2 text-xs text-stone-600">
            <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-2.5 space-y-1">
              <span className="font-semibold text-stone-700 block">Thành phần cần lưu ý:</span>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                {dish.recipeItems && dish.recipeItems.length > 0
                  ? `Chế biến từ các nguyên liệu chính: ${dish.recipeItems.slice(0, 4).map(i => i.ingredientName).join(', ')}...`
                  : 'Chế biến từ nguyên liệu tự nhiên tươi ngon, an toàn vệ sinh thực phẩm.'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>100% nguyên liệu tươi mới, không chất bảo quản.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Balanced 2-Column Section: Left Recipe Table (8 Cols) + Right Interactive Estimator (4 Cols) */}
      <div id="recipe-section" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Recipe & Ingredient Consumption Breakdown */}
        <div className="lg:col-span-8 rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-7 shadow-xs space-y-5">
          <div className="flex items-start gap-3 border-b border-stone-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight">
                Bảng định lượng công thức & ước tính tiêu hao nguyên liệu
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Tổng lượng tiêu hao = Số bàn ({tableCount} bàn) × Số phần/bàn ({portionsPerTable} phần) × Định lượng 01 phần
              </p>
            </div>
          </div>

          {/* Clean Recipe Table */}
          <div className="overflow-x-auto rounded-xl border border-stone-200/80">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 text-stone-600 font-semibold text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Nguyên liệu</th>
                  <th className="py-3 px-4">Đơn vị</th>
                  <th className="py-3 px-4 text-right">Định lượng / 01 phần</th>
                  <th className="py-3 px-4 text-right">Tiêu hao ({totalPortions} phần)</th>
                  <th className="py-3 px-4">Ghi chú chuẩn bị</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 bg-white">
                {dish.recipeItems.map((item) => {
                  const perPortion = Number(item.quantity) * portionMultiplier;
                  const totalNeeded = perPortion * totalPortions;
                  return (
                    <tr key={item.id} className="hover:bg-amber-50/20 transition-colors">
                      <td className="py-3 px-4 font-semibold text-stone-900">
                        {item.ingredientName}
                      </td>
                      <td className="py-3 px-4">
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700 border border-stone-200/60">
                          {item.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-stone-700 tabular-nums">
                        {formatQuantity(perPortion)} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-amber-800 tabular-nums">
                        {formatQuantity(totalNeeded)} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-stone-500">
                        {item.note || 'Theo tiêu chuẩn đầu bếp trưởng'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pt-2 text-xs text-stone-500 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Định lượng được chuẩn hóa bởi Bếp trưởng, tự động đồng bộ khi xuất kho chuẩn bị tiệc.</span>
          </div>
        </div>

        {/* Right Column: Interactive Banquet Estimator & Quick Action */}
        <div className="lg:col-span-4 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200/80 shrink-0">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-stone-900 tracking-tight">
                Dự toán theo quy mô tiệc
              </h3>
              <p className="text-[11px] text-stone-500">
                Mô phỏng tiêu hao và chi phí món ăn
              </p>
            </div>
          </div>

          {/* Stepper Controls */}
          <div className="space-y-3.5 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl border border-stone-200/80 bg-stone-50/60">
              <span className="font-medium text-stone-700">Số phần mỗi bàn:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPortionsPerTable((p) => Math.max(1, p - 1))}
                  className="h-7 w-7 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 font-bold text-stone-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs text-xs"
                >
                  -
                </button>
                <input
                  id="portionStepp"
                  type="number"
                  min={1}
                  max={20}
                  value={portionsPerTable}
                  onChange={(e) => setPortionsPerTable(Math.max(1, Number(e.target.value) || 1))}
                  className="w-10 rounded-lg border border-stone-200 bg-white py-1 text-center font-bold text-xs text-stone-800 focus:outline-none focus:border-amber-600 shadow-2xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setPortionsPerTable((p) => p + 1)}
                  className="h-7 w-7 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 font-bold text-stone-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs text-xs"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-stone-200/80 bg-stone-50/60">
              <div>
                <span className="font-medium text-stone-700 block">Số lượng bàn tiệc:</span>
                <span className="text-[10px] text-stone-400 tabular-nums">(~{estimatedGuests} khách tham dự)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTableCount((t) => Math.max(1, t - 1))}
                  className="h-7 w-7 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 font-bold text-stone-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs text-xs"
                >
                  -
                </button>
                <input
                  id="tablesStepp"
                  type="number"
                  min={1}
                  max={100}
                  value={tableCount}
                  onChange={(e) => setTableCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-12 rounded-lg border border-stone-200 bg-white py-1 text-center font-bold text-xs text-stone-800 focus:outline-none focus:border-amber-600 shadow-2xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setTableCount((t) => t + 1)}
                  className="h-7 w-7 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 font-bold text-stone-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs text-xs"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Cost Summary Box */}
          <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/70 space-y-2">
            <div className="flex justify-between items-center text-xs text-stone-600">
              <span>Tổng số phần phục vụ:</span>
              <strong className="font-bold text-stone-900 tabular-nums">
                {totalPortions} phần
              </strong>
            </div>
            <div className="flex justify-between items-center text-xs text-stone-600">
              <span>Đơn giá niêm yết ({estimatedGuests} khách):</span>
              <span className="tabular-nums font-medium text-stone-800">
                {formatVnd(activeUnitPrice)} / phần
              </span>
            </div>
            <div className="pt-2 border-t border-amber-200 flex justify-between items-baseline">
              <span className="text-xs font-semibold text-amber-900">Tổng chi phí món:</span>
              <span className="text-xl font-bold text-amber-950 tabular-nums">
                {formatVnd(totalDishCost)}
              </span>
            </div>
          </div>

          {/* Quick CTA */}
          <button
            type="button"
            onClick={handleAddToMenuBuilder}
            className="w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Utensils className="h-4 w-4" />
            <span>Đưa {totalPortions} phần vào bàn tiệc tự phối</span>
          </button>

          {/* Banquet Commitments */}
          <div className="space-y-1.5 text-[11px] text-stone-500 pt-2 border-t border-stone-100">
            <div className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Khóa giá niêm yết, không phụ thu phát sinh</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Phục vụ đồng loạt nóng sốt đúng giờ tiệc</span>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Dish Image Lightbox Portal */}
      {isImageFullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Ảnh toàn màn hình món ${dish.name}`}
            onClick={() => setIsImageFullscreen(false)}
            className="fixed inset-0 z-[140] bg-stone-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setIsImageFullscreen(false)}
              aria-label="Đóng xem ảnh toàn màn hình"
              className="absolute top-4 right-4 sm:top-6 sm:right-6 h-11 w-11 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <img
              src={dish.imageUrl || DEFAULT_DISH_IMAGE}
              alt={dish.name}
              onError={handleImageError}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] max-w-[92vw] w-auto h-auto object-contain rounded-2xl shadow-2xl border border-white/15 select-none"
            />

            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-4 text-center space-y-1 max-w-xl px-4"
            >
              <div className="inline-flex items-center gap-2 text-xs text-amber-300 font-semibold">
                <span>{dish.code}</span>
                <span>•</span>
                <span>{dish.categoryName}</span>
                <span>•</span>
                <span>{formatVnd(activeUnitPrice)} / phần</span>
              </div>
              <p className="text-base sm:text-lg font-bold text-white tracking-tight">{dish.name}</p>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
