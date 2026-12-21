import React, { useMemo } from 'react';
import { Trash2 } from 'lucide-react';
import { MultiSelect, type MultiSelectOption } from '../arc/multi-select/multi-select';
import type { IngredientDto } from '../../services/types';
import { formatQuantity } from '../../hooks/useFormatters';

export interface StockExportFormItem {
  ingredientId: number;
  requestedQuantity: string;
  note: string;
}

interface StockExportIngredientsFieldProps {
  ingredients: IngredientDto[];
  items: StockExportFormItem[];
  onChange: (items: StockExportFormItem[]) => void;
  label?: string;
}

export const StockExportIngredientsField: React.FC<StockExportIngredientsFieldProps> = ({
  ingredients,
  items,
  onChange,
  label = 'Chọn nguyên liệu yêu cầu xuất kho *',
}) => {
  const ingredientMap = useMemo(() => {
    const map = new Map<number, IngredientDto>();
    ingredients.forEach((ing) => map.set(ing.id, ing));
    return map;
  }, [ingredients]);

  const options = useMemo<MultiSelectOption[]>(
    () =>
      ingredients.map((ing) => ({
        value: String(ing.id),
        label: ing.name,
        meta: `Tồn ${formatQuantity(ing.currentStock)} ${ing.unit}`,
        keywords: `${ing.code} ${ing.unit}`,
      })),
    [ingredients]
  );

  const selectedValues = useMemo(
    () => items.filter((it) => it.ingredientId > 0).map((it) => String(it.ingredientId)),
    [items]
  );

  const handleMultiSelectChange = (nextValues: string[]) => {
    const existingById = new Map<number, StockExportFormItem>();
    items.forEach((it) => {
      if (it.ingredientId > 0) existingById.set(it.ingredientId, it);
    });

    const nextItems: StockExportFormItem[] = nextValues
      .map((val) => Number(val))
      .filter((id) => id > 0)
      .map((id) => existingById.get(id) ?? { ingredientId: id, requestedQuantity: '1', note: '' });

    onChange(nextItems);
  };

  const updateRow = (ingredientId: number, patch: Partial<StockExportFormItem>) => {
    onChange(items.map((it) => (it.ingredientId === ingredientId ? { ...it, ...patch } : it)));
  };

  const removeRow = (ingredientId: number) => {
    onChange(items.filter((it) => it.ingredientId !== ingredientId));
  };

  return (
    <div className="space-y-3 pt-2 border-t border-stone-100">
      <MultiSelect
        searchable
        label={label}
        options={options}
        value={selectedValues}
        onValueChange={handleMultiSelectChange}
        placeholder="Nhập tên hoặc mã để tìm và chọn nhiều nguyên liệu..."
        searchPlaceholder="Nhập tên hoặc mã để tìm và chọn nhiều nguyên liệu..."
        emptyText="Không tìm thấy nguyên liệu phù hợp"
        maxVisible={3}
      />

      {items.length > 0 ? (
        <div className="rounded-lg border border-stone-200 overflow-hidden bg-white">
          <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-stone-50 border-b border-stone-200 text-[11px] font-bold text-stone-600">
            <div className="col-span-5">Nguyên liệu đã chọn ({items.length})</div>
            <div className="col-span-3 text-right">Số lượng xuất</div>
            <div className="col-span-3">Ghi chú</div>
            <div className="col-span-1 text-right">Xóa</div>
          </div>

          <div className="divide-y divide-stone-100">
            {items.map((row) => {
              const ing = ingredientMap.get(row.ingredientId);
              if (!ing) return null;
              return (
                <div key={row.ingredientId} className="grid grid-cols-12 gap-2 px-3 py-2 items-center">
                  <div className="col-span-5 min-w-0">
                    <div className="font-bold text-stone-900 truncate">{ing.name}</div>
                    <div className="text-[11px] text-stone-500 tabular-nums truncate">
                      {ing.code} • Tồn {formatQuantity(ing.currentStock)} {ing.unit}
                    </div>
                  </div>

                  <div className="col-span-3 flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      required
                      aria-label={`Số lượng ${ing.name}`}
                      value={row.requestedQuantity}
                      onChange={(e) => updateRow(row.ingredientId, { requestedQuantity: e.target.value })}
                      placeholder="0"
                      className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-right font-semibold tabular-nums focus:border-amber-700 focus:outline-none"
                    />
                    <span className="text-[11px] text-stone-500 shrink-0 min-w-7">{ing.unit}</span>
                  </div>

                  <div className="col-span-3">
                    <input
                      value={row.note}
                      aria-label={`Ghi chú ${ing.name}`}
                      onChange={(e) => updateRow(row.ingredientId, { note: e.target.value })}
                      placeholder="Ghi chú"
                      className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 focus:border-amber-700 focus:outline-none"
                    />
                  </div>

                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      aria-label={`Xóa ${ing.name}`}
                      onClick={() => removeRow(row.ingredientId)}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-stone-200 bg-stone-50/60 px-3 py-3 text-center text-[11px] text-stone-500">
          Chưa có nguyên liệu nào được chọn. Nhập từ khóa vào ô tìm kiếm phía trên để chọn cùng lúc nhiều nguyên liệu.
        </div>
      )}
    </div>
  );
};
