import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, RotateCcw, Search, X } from 'lucide-react';
import type { EligibleOrderForExportDto } from '../../services/stockExportService';
import { formatDateTimeVn } from '../../hooks/useFormatters';

export type StockExportMode = 'ORDER' | 'STANDALONE';

interface StockExportOrderFieldProps {
  mode: StockExportMode;
  onModeChange: (mode: StockExportMode) => void;
  orders: EligibleOrderForExportDto[];
  selectedOrderId: number | null;
  onSelectOrder: (order: EligibleOrderForExportDto | null) => void;
  onResetOrderItems?: (order: EligibleOrderForExportDto) => void;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

export function toVnDateTimeLocalInput(iso?: string | null, fallbackMinusHours = 0): string {
  if (!iso) {
    const d = new Date(Date.now() + 2 * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  const baseMs = new Date(iso).getTime() - fallbackMinusHours * 3600 * 1000;
  const vnDate = new Date(baseMs + 7 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${vnDate.getUTCFullYear()}-${pad(vnDate.getUTCMonth() + 1)}-${pad(vnDate.getUTCDate())}T${pad(vnDate.getUTCHours())}:${pad(vnDate.getUTCMinutes())}`;
}

export const StockExportOrderField: React.FC<StockExportOrderFieldProps> = ({
  mode,
  onModeChange,
  orders,
  selectedOrderId,
  onSelectOrder,
  onResetOrderItems,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});

  const selectedOrder = useMemo(
    () => (selectedOrderId != null ? orders.find((o) => o.orderId === selectedOrderId) ?? null : null),
    [orders, selectedOrderId]
  );

  const filteredOrders = useMemo(() => {
    if (!query.trim()) return orders;
    const q = normalizeSearch(query);
    return orders.filter((o) =>
      normalizeSearch(`${o.orderCode} ${o.customerName} ${o.eventLocation}`).includes(q)
    );
  }, [orders, query]);

  const syncMenuPosition = useCallback(() => {
    const el = controlRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const maxHeight = Math.max(160, Math.min(260, spaceBelow));
    setMenuStyle({
      position: 'fixed',
      top: `${rect.bottom + 6}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      maxHeight: `${maxHeight}px`,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    syncMenuPosition();
    window.addEventListener('resize', syncMenuPosition);
    window.addEventListener('scroll', syncMenuPosition, true);
    return () => {
      window.removeEventListener('resize', syncMenuPosition);
      window.removeEventListener('scroll', syncMenuPosition, true);
    };
  }, [open, syncMenuPosition]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const dropdownNode = open ? (
    <div
      ref={menuRef}
      style={menuStyle}
      role="listbox"
      aria-label="Danh sách đơn đặt tiệc chờ xuất kho"
      className="z-[95] overflow-y-auto rounded-lg border border-stone-200 bg-white p-1 shadow-xl text-xs"
    >
      {filteredOrders.length === 0 ? (
        <div className="px-3 py-3.5 text-center text-stone-500">
          {orders.length === 0
            ? 'Hiện không có đơn tiệc đặt trước nào đang chờ xuất kho.'
            : 'Không tìm thấy đơn đặt tiệc khớp từ khóa.'}
        </div>
      ) : (
        filteredOrders.map((ord) => {
          const isSelected = ord.orderId === selectedOrderId;
          return (
            <button
              key={ord.orderId}
              type="button"
              role="option"
              aria-selected={isSelected}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSelectOrder(ord);
                setOpen(false);
                setQuery('');
              }}
              className={`w-full text-left px-3 py-2 rounded-md transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                isSelected ? 'bg-amber-50/80 text-amber-950' : 'hover:bg-stone-50 text-stone-800'
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-stone-900 tabular-nums">{ord.orderCode}</span>
                  <span className="text-stone-400">•</span>
                  <span className="font-semibold text-stone-800 truncate">{ord.customerName}</span>
                  {ord.hasActiveExportRequest && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                      Đang có phiếu xuất mở
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-stone-500 tabular-nums truncate">
                  {ord.tableCount} bàn • Tiệc {formatDateTimeVn(ord.eventDateTime)} • {ord.eventLocation}
                </div>
              </div>
              <div className="shrink-0 pt-0.5 text-amber-700">
                {isSelected && <Check className="h-4 w-4" />}
              </div>
            </button>
          );
        })
      )}
    </div>
  ) : null;

  return (
    <div ref={rootRef} className="space-y-2.5 pb-3 border-b border-stone-100">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="font-bold text-stone-700">Loại phiếu xuất kho *</span>
        <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
          <button
            type="button"
            onClick={() => onModeChange('ORDER')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'ORDER'
                ? 'bg-amber-700 text-white shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Xuất theo đơn đặt tiệc
          </button>
          <button
            type="button"
            onClick={() => {
              onModeChange('STANDALONE');
              onSelectOrder(null);
              setOpen(false);
              setQuery('');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'STANDALONE'
                ? 'bg-amber-700 text-white shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Xuất lẻ nội bộ không gắn đơn
          </button>
        </div>
      </div>

      {mode === 'ORDER' ? (
        <div className="space-y-2">
          <label className="block font-bold text-stone-700">Đơn đặt tiệc cần xuất kho *</label>
          <div
            ref={controlRef}
            onClick={() => {
              setOpen(true);
              inputRef.current?.focus();
            }}
            className={`flex items-center gap-2 w-full min-h-[38px] rounded-lg border px-3 py-1.5 bg-white cursor-text transition-colors ${
              open ? 'border-amber-700' : 'border-stone-200 hover:border-stone-300'
            }`}
          >
            <Search className="h-3.5 w-3.5 text-stone-400 shrink-0" />
            {selectedOrder && !open ? (
              <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                <div className="truncate">
                  <span className="font-bold text-stone-900 tabular-nums">{selectedOrder.orderCode}</span>
                  <span className="text-stone-400 mx-1.5">•</span>
                  <span className="font-medium text-stone-700">{selectedOrder.customerName}</span>
                  <span className="text-stone-400 mx-1.5">•</span>
                  <span className="text-stone-500 tabular-nums">
                    {selectedOrder.tableCount} bàn, {formatDateTimeVn(selectedOrder.eventDateTime)}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Bỏ chọn đơn đặt tiệc"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectOrder(null);
                  }}
                  className="p-0.5 rounded text-stone-400 hover:text-stone-700 cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-label="Đơn đặt tiệc cần xuất kho"
                aria-expanded={open}
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setOpen(false);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filteredOrders.length > 0) {
                      onSelectOrder(filteredOrders[0]);
                      setOpen(false);
                      setQuery('');
                    }
                  }
                }}
                placeholder={
                  orders.length > 0
                    ? `Tìm theo mã đơn, khách hàng, địa điểm trong ${orders.length} đơn chờ xuất...`
                    : 'Hiện chưa có đơn tiệc đặt trước nào đang chờ xuất kho'
                }
                className="flex-1 min-w-0 bg-transparent text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none"
              />
            )}
            <ChevronDown
              className={`h-4 w-4 text-stone-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </div>

          {typeof document !== 'undefined' && dropdownNode
            ? createPortal(dropdownNode, document.body)
            : dropdownNode}

          {selectedOrder && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2 text-[11px] text-stone-600">
              <div className="tabular-nums">
                Tự động gắn giá vốn và tiến độ xuất kho cho đơn{' '}
                <strong className="text-stone-900">{selectedOrder.orderCode}</strong> • Địa điểm:{' '}
                <span className="font-medium text-stone-800">{selectedOrder.eventLocation}</span>
              </div>
              {onResetOrderItems && selectedOrder.items.length > 0 && (
                <button
                  type="button"
                  onClick={() => onResetOrderItems(selectedOrder)}
                  className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Lấy lại định lượng theo đơn</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2 text-[11px] text-stone-600">
          Phiếu xuất lẻ nội bộ không gắn vào đơn tiệc cụ thể. Hệ thống tự động bảo vệ phần tồn kho đang giữ cho các đơn tiệc trong tuần.
        </div>
      )}
    </div>
  );
};
