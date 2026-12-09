import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2, UtensilsCrossed, AlertCircle, Loader2, Save, History, AlertTriangle } from 'lucide-react';
import type {
  CategoryDto,
  DishDetailDto,
  DishPriceHistoryDto,
  DishStatus,
  DishUpsertPayload,
  IngredientDto,
  RecipeItemRequestPayload,
} from '../../services/types';
import { catalogService } from '../../services/catalogService';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../hooks/useToast';

interface DishFormModalProps {
  initialDish?: DishDetailDto | null;
  categories: CategoryDto[];
  ingredients: IngredientDto[];
  onClose: () => void;
  onSaved: (savedDish: DishDetailDto) => void;
}

export const DishFormModal: React.FC<DishFormModalProps> = ({
  initialDish,
  categories,
  ingredients,
  onClose,
  onSaved,
}) => {
  const { showToast } = useToast();
  const isEdit = Boolean(initialDish);

  const [code, setCode] = useState<string>(initialDish?.code || '');
  const [name, setName] = useState<string>(initialDish?.name || '');
  const [categoryId, setCategoryId] = useState<number>(
    initialDish?.categoryId || categories[0]?.id || 0
  );
  const [price, setPrice] = useState<string>(
    initialDish ? String(Math.round(Number(initialDish.price))) : '350000'
  );
  const [priceTable10, setPriceTable10] = useState<string>(
    initialDish?.priceTable10 != null ? String(Math.round(Number(initialDish.priceTable10))) : ''
  );
  const portionScalePct = Number(initialDish?.table10PortionIncreasePercent ?? 60);
  const priceScalePct = Number(initialDish?.table10PriceIncreasePercent ?? 60);
  const [priceChangeReason, setPriceChangeReason] = useState<string>('');
  const [priceHistories, setPriceHistories] = useState<DishPriceHistoryDto[]>([]);
  const [showHistories, setShowHistories] = useState<boolean>(false);
  const [status, setStatus] = useState<DishStatus>(initialDish?.status || 'ACTIVE');
  const [imageUrl, setImageUrl] = useState<string>(initialDish?.imageUrl || '');
  const [description, setDescription] = useState<string>(initialDish?.description || '');

  const [recipeRows, setRecipeRows] = useState<RecipeItemRequestPayload[]>(() => {
    if (initialDish && initialDish.recipeItems.length > 0) {
      return initialDish.recipeItems.map((r) => ({
        ingredientId: r.ingredientId,
        quantity: Number(r.quantity),
        note: r.note || '',
      }));
    }
    return ingredients.length > 0
      ? [{ ingredientId: ingredients[0].id, quantity: 0.3, note: '' }]
      : [];
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!isEdit || !initialDish?.id) return;
    let mounted = true;
    catalogService
      .getDishPriceHistories(initialDish.id)
      .then((rows) => {
        if (mounted) setPriceHistories(rows || []);
      })
      .catch(() => {
        // ignore optional history failure
      });
    return () => {
      mounted = false;
    };
  }, [isEdit, initialDish?.id]);

  const estimatedCost = useMemo(() => {
    return recipeRows.reduce((sum, row) => {
      const ing = ingredients.find((i) => i.id === Number(row.ingredientId));
      const qty = Number(row.quantity) || 0;
      const unitCost = ing?.avgUnitCost ?? 0;
      return sum + qty * unitCost;
    }, 0);
  }, [recipeRows, ingredients]);

  const numericPricePreview = Number(price) || 0;
  const grossMarginPercent = useMemo(() => {
    if (numericPricePreview <= 0) return 0;
    return ((numericPricePreview - estimatedCost) / numericPricePreview) * 100;
  }, [numericPricePreview, estimatedCost]);

  const effectivePrice10Preview = useMemo(() => {
    const trimmed = priceTable10.trim();
    if (trimmed !== '' && Number(trimmed) >= 1000) {
      return Number(trimmed);
    }
    return Math.round((numericPricePreview * (1 + priceScalePct / 100)) / 1000) * 1000;
  }, [numericPricePreview, priceTable10, priceScalePct]);

  const estimatedCost10 = useMemo(
    () => estimatedCost * (1 + portionScalePct / 100),
    [estimatedCost, portionScalePct]
  );

  const grossMarginPercent10 = useMemo(() => {
    if (effectivePrice10Preview <= 0) return 0;
    return ((effectivePrice10Preview - estimatedCost10) / effectivePrice10Preview) * 100;
  }, [effectivePrice10Preview, estimatedCost10]);

  const initialP10Str = initialDish?.priceTable10 != null ? String(Math.round(Number(initialDish.priceTable10))) : '';
  const priceChanged =
    isEdit &&
    initialDish &&
    (Math.round(Number(initialDish.price)) !== Math.round(numericPricePreview) ||
      initialP10Str !== priceTable10.trim());

  const addRecipeRow = () => {
    const usedIds = new Set(recipeRows.map((r) => Number(r.ingredientId)));
    const nextIng = ingredients.find((i) => !usedIds.has(i.id)) || ingredients[0];
    if (!nextIng) return;
    setRecipeRows((prev) => [
      ...prev,
      { ingredientId: nextIng.id, quantity: 0.2, note: '' },
    ]);
  };

  const removeRecipeRow = (index: number) => {
    setRecipeRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateRecipeRow = (
    index: number,
    field: keyof RecipeItemRequestPayload,
    value: string | number
  ) => {
    setRecipeRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!code.trim() || !name.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ mã món ăn và tên món ăn.');
      return;
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 1000) {
      setErrorMsg('Giá bán một phần món phải từ 1.000 VND trở lên.');
      return;
    }

    if (recipeRows.length === 0) {
      setErrorMsg('Mỗi món ăn bắt buộc phải có ít nhất 01 nguyên liệu trong công thức.');
      return;
    }

    const seenIds = new Set<number>();
    for (const row of recipeRows) {
      if (Number.isNaN(Number(row.quantity)) || Number(row.quantity) <= 0) {
        setErrorMsg('Định lượng nguyên liệu bắt buộc phải lớn hơn 0.');
        return;
      }
      if (seenIds.has(Number(row.ingredientId))) {
        setErrorMsg('Không được chọn trùng lặp cùng một nguyên liệu trong một món ăn.');
        return;
      }
      seenIds.add(Number(row.ingredientId));
    }

    const trimmedP10 = priceTable10.trim();
    let parsedPrice10: number | null = null;
    if (trimmedP10 !== '') {
      parsedPrice10 = Number(trimmedP10);
      if (Number.isNaN(parsedPrice10) || parsedPrice10 < 1000) {
        setErrorMsg('Đơn giá bàn 10 người (nếu nhập) phải từ 1.000 VND trở lên.');
        return;
      }
    }

    const payload: DishUpsertPayload = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      categoryId: Number(categoryId),
      price: numericPrice,
      priceTable10: parsedPrice10,
      priceChangeReason: priceChangeReason.trim() || undefined,
      status,
      imageUrl: imageUrl.trim() || undefined,
      description: description.trim() || undefined,
      recipeItems: recipeRows.map((r) => ({
        ingredientId: Number(r.ingredientId),
        quantity: Number(r.quantity),
        note: r.note?.trim() || undefined,
      })),
    };

    setSaving(true);
    try {
      const saved =
        isEdit && initialDish
          ? await catalogService.updateDish(initialDish.id, payload)
          : await catalogService.createDish(payload);
      showToast(
        isEdit
          ? `Đã cập nhật món ăn "${saved.name}" thành công.`
          : `Đã tạo món ăn "${saved.name}" thành công.`,
        'success'
      );
      onSaved(saved);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Không thể lưu thông tin món ăn.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4 sm:p-6 animate-fade-in">
      <div className="w-full max-w-4xl rounded-3xl border border-stone-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-6 sm:px-8 py-5 bg-stone-50/80">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-700 text-white font-bold shadow-xs">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900 tracking-tight">
                {isEdit ? `Chỉnh sửa món ăn: ${initialDish?.name}` : 'Thêm món ăn mới vào thực đơn'}
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Khai báo thông tin món tiệc, đơn giá 01 phần (VND) và công thức nguyên liệu chuẩn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-stone-400 hover:bg-stone-200/80 hover:text-stone-700 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-6 text-xs">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-800 text-xs">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Basic Info */}
          <div>
            <h3 className="font-bold text-sm text-stone-900 mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-600" />
              <span>Thông tin cơ bản món ăn</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-3">
                <label className="block font-semibold text-stone-700 mb-1">
                  Mã món ăn <span className="text-amber-700">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="VD: DISH-011"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 tabular-nums font-semibold text-stone-900 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block font-semibold text-stone-700 mb-1">
                  Tên món ăn <span className="text-amber-700">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Bào Ngư Vi Cá Sốt Hoàng Kim"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-semibold text-stone-900 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block font-semibold text-stone-700 mb-1">
                  Danh mục món <span className="text-amber-700">*</span>
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-medium text-stone-800 focus:border-amber-600 focus:outline-none cursor-pointer"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-6">
                <label className="block font-semibold text-stone-700 mb-1">
                  Đơn giá bàn 6 khách — Mốc 100% (VND) <span className="text-amber-700">*</span>
                </label>
                <input
                  type="number"
                  min={1000}
                  step={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-bold text-amber-700 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-stone-500">
                    Vốn bàn 6:{' '}
                    <strong className="text-stone-800 tabular-nums">
                      {Math.round(estimatedCost).toLocaleString('vi-VN')} ₫
                    </strong>
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      grossMarginPercent < 20 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    (Biên LN bàn 6: {grossMarginPercent.toFixed(1)}%)
                  </span>
                </div>
              </div>

              <div className="sm:col-span-6">
                <label className="block font-semibold text-stone-700 mb-1">
                  Đơn giá bàn 10 khách (để trống tự tính +{priceScalePct}%)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={1}
                  value={priceTable10}
                  onChange={(e) => setPriceTable10(e.target.value)}
                  placeholder={`Tự động: ${effectivePrice10Preview.toLocaleString('vi-VN')} VND`}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-bold text-stone-900 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-stone-500">
                    Áp dụng:{' '}
                    <strong className="text-stone-900 tabular-nums">
                      {Math.round(effectivePrice10Preview).toLocaleString('vi-VN')} ₫
                    </strong>{' '}
                    • Vốn bàn 10 (+{portionScalePct}%):{' '}
                    <strong className="text-stone-800 tabular-nums">
                      {Math.round(estimatedCost10).toLocaleString('vi-VN')} ₫
                    </strong>
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      grossMarginPercent10 < 20 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    (Biên LN bàn 10: {grossMarginPercent10.toFixed(1)}%)
                  </span>
                </div>
              </div>

              {(numericPricePreview > 0 && (grossMarginPercent < 20 || grossMarginPercent10 < 20)) && (
                <div className="sm:col-span-12 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>
                    Cảnh báo biên lợi nhuận gộp thấp (&lt; 20%): Bàn 6 = {grossMarginPercent.toFixed(1)}%, Bàn 10 = {grossMarginPercent10.toFixed(1)}%. Vui lòng kiểm tra lại giá bán hoặc định lượng.
                  </span>
                </div>
              )}

              {priceChanged && (
                <div className="sm:col-span-12">
                  <label className="block font-semibold text-stone-700 mb-1">
                    Lý do thay đổi đơn giá
                  </label>
                  <input
                    type="text"
                    value={priceChangeReason}
                    onChange={(e) => setPriceChangeReason(e.target.value)}
                    placeholder="VD: Điều chỉnh theo biến động giá nguyên liệu nhập..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
                  />
                </div>
              )}

              <div className="sm:col-span-4">
                <label className="block font-semibold text-stone-700 mb-1">
                  Trạng thái phục vụ
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as DishStatus)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-medium text-stone-800 focus:border-amber-600 focus:outline-none cursor-pointer"
                >
                  <option value="ACTIVE">Phục vụ (ACTIVE)</option>
                  <option value="HIDDEN">Tạm ẩn (HIDDEN)</option>
                </select>
              </div>

              <div className="sm:col-span-4">
                <label className="block font-semibold text-stone-700 mb-1">
                  Đường dẫn hình ảnh (URL)
                </label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
                />
              </div>

              <div className="sm:col-span-12">
                <label className="block font-semibold text-stone-700 mb-1">
                  Mô tả hương vị & thành phần món ăn
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả tóm tắt món ăn phục vụ theo chuẩn tiệc cưới sang trọng..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Recipe Configuration */}
          <div className="border-t border-stone-200 pt-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-stone-900 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-600" />
                  <span>Công thức định lượng nguyên liệu (01 phần tiệc)</span>
                </h3>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Định mức sử dụng kho: Khi khách đặt tiệc, hệ thống nhân tự động số lượng bàn để khóa giữ kho
                </p>
              </div>

              <button
                type="button"
                onClick={addRecipeRow}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer shadow-2xs self-start sm:self-auto"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm nguyên liệu</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {recipeRows.map((row, idx) => {
                const selectedIng = ingredients.find(
                  (i) => i.id === Number(row.ingredientId)
                );
                return (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-xl border border-stone-200/90 bg-stone-50/80 p-3 hover:bg-stone-50 transition-colors"
                  >
                    {/* Ingredient Select */}
                    <div className="flex-1 min-w-0">
                      <select
                        value={row.ingredientId}
                        onChange={(e) =>
                          updateRecipeRow(idx, 'ingredientId', Number(e.target.value))
                        }
                        className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 focus:outline-none focus:border-amber-600 cursor-pointer shadow-2xs"
                      >
                        {ingredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.code} - {ing.name} ({ing.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quantity + Unit Badge */}
                    <div className="flex items-center gap-1.5 w-full sm:w-44 shrink-0">
                      <input
                        type="number"
                        step="0.01"
                        min="0.001"
                        required
                        value={row.quantity}
                        onChange={(e) =>
                          updateRecipeRow(idx, 'quantity', Number(e.target.value))
                        }
                        className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-right font-bold text-amber-800 focus:outline-none focus:border-amber-600 shadow-2xs tabular-nums"
                      />
                      <span className="inline-flex items-center justify-center px-2.5 py-2 rounded-xl bg-white border border-stone-200 text-stone-600 font-bold text-xs shrink-0 shadow-2xs">
                        {selectedIng?.unit || 'đv'}
                      </span>
                      <span className="text-[10px] text-amber-800 font-semibold whitespace-nowrap">
                        Bàn 10: {(Number(row.quantity || 0) * (1 + portionScalePct / 100)).toFixed(3).replace(/\.?0+$/, '')}
                      </span>
                    </div>

                    {/* Note */}
                    <div className="w-full sm:w-56 shrink-0">
                      <input
                        type="text"
                        value={row.note || ''}
                        onChange={(e) => updateRecipeRow(idx, 'note', e.target.value)}
                        placeholder="Ghi chú sơ chế..."
                        className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-700 focus:outline-none focus:border-amber-600 shadow-2xs"
                      />
                    </div>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => removeRecipeRow(idx)}
                      disabled={recipeRows.length <= 1}
                      className="p-2 text-stone-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer rounded-lg hover:bg-rose-50 transition-colors self-end sm:self-auto shrink-0"
                      title="Xóa dòng"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {isEdit && priceHistories.length > 0 && (
            <div className="border-t border-stone-200 pt-4 space-y-2">
              <button
                type="button"
                onClick={() => setShowHistories((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-amber-700 cursor-pointer"
              >
                <History className="h-4 w-4" />
                <span>
                  {showHistories
                    ? `Ẩn lịch sử thay đổi giá (${priceHistories.length})`
                    : `Xem lịch sử thay đổi giá (${priceHistories.length})`}
                </span>
              </button>
              {showHistories && (
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 divide-y divide-stone-200 max-h-40 overflow-y-auto">
                  {priceHistories.map((h) => (
                    <div key={h.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div>
                        <span className="line-through text-stone-400 tabular-nums">
                          {Math.round(h.oldPrice).toLocaleString('vi-VN')} ₫
                        </span>
                        <span className="mx-1.5 font-bold text-stone-600">→</span>
                        <span className="font-bold text-amber-800 tabular-nums">
                          {Math.round(h.newPrice).toLocaleString('vi-VN')} ₫
                        </span>
                        {h.reason && <span className="ml-2 text-stone-600">({h.reason})</span>}
                      </div>
                      <div className="text-stone-500">
                        {h.changedByName} • {new Date(h.changedAt).toLocaleString('vi-VN')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-end gap-3 border-t border-stone-200 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              Hủy Bỏ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 px-4 py-2 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{isEdit ? 'Lưu Thay Đổi' : 'Tạo Món Ăn'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
