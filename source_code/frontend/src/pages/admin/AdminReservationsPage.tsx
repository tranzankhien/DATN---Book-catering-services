import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  Calendar,
  CalendarClock,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  PackageCheck,
  ShoppingCart,
  ExternalLink,
  X,
} from 'lucide-react';
import { reservationService } from '../../services/reservationService';
import { supplierService } from '../../services/supplierService';
import type {
  ReservationStatus,
  StockAvailabilityDto,
  StockReservationDto,
  SupplierDto,
} from '../../services/types';
import { formatQuantity, formatDateTimeVn } from '../../hooks/useFormatters';
import { LoadingState, ErrorState } from '../../components/StatusStates';
import { extractErrorMessage } from '../../services/apiClient';
import { Pagination, usePagination } from '../../components/common/Pagination';
import { useToast } from '../../hooks/useToast';

function getMondayOfOffsetWeek(offsetWeeks: number): string {
  const now = new Date();
  const vnNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
  const day = vnNow.getDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  vnNow.setDate(vnNow.getDate() + diffToMonday + offsetWeeks * 7);
  const y = vnNow.getFullYear();
  const m = String(vnNow.getMonth() + 1).padStart(2, '0');
  const d = String(vnNow.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

const RESERVATION_STATUS_META: Record<
  ReservationStatus,
  { label: string; badgeClass: string }
> = {
  ACTIVE: { label: 'Đang giữ (15p)', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  WEEKLY_COMMITTED: { label: 'Đã cam kết tuần sau', badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  CONSUMED: { label: 'Đã trừ kho (Trong tuần)', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  FULFILLED: { label: 'Đã xuất dùng tiệc', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  RELEASED: { label: 'Đã giải phóng (Hủy)', badgeClass: 'bg-stone-100 text-stone-600 border-stone-200' },
  EXPIRED: { label: 'Hết hạn (15p)', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const AdminReservationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const weekOptions = useMemo(() => {
    return [0, 1, 2, 3, 4].map((offset) => {
      const start = getMondayOfOffsetWeek(offset);
      const end = addDaysIso(start, 6);
      const tag = offset === 0 ? 'Tuần hiện tại' : `Tuần +${offset}`;
      return {
        offset,
        start,
        end,
        label: `${tag} (${start} → ${end})`,
      };
    });
  }, []);

  const [activeTab, setActiveTab] = useState<'availability' | 'reservations'>('availability');
  const [selectedWeekStart, setSelectedWeekStart] = useState<string>(weekOptions[0].start);
  const [resWeekFilter, setResWeekFilter] = useState<string>('');

  const [availabilities, setAvailabilities] = useState<StockAvailabilityDto[]>([]);
  const [loadingAvail, setLoadingAvail] = useState<boolean>(true);
  const [availKeyword, setAvailKeyword] = useState<string>('');

  const [reservations, setReservations] = useState<StockReservationDto[]>([]);
  const [loadingRes, setLoadingRes] = useState<boolean>(true);
  const [resStatus, setResStatus] = useState<ReservationStatus | ''>('');
  const [resKeyword, setResKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [resPageSize, setResPageSize] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalResElements, setTotalResElements] = useState<number>(0);

  const [error, setError] = useState<string | null>(null);

  // Schedule Purchase Modal
  const [showScheduleModal, setShowScheduleModal] = useState<boolean>(false);
  const [suppliers, setSuppliers] = useState<SupplierDto[]>([]);
  const [scheduleSupplierId, setScheduleSupplierId] = useState<number | ''>('');
  const [schedulePlannedDate, setSchedulePlannedDate] = useState<string>(selectedWeekStart);
  const [scheduleNote, setScheduleNote] = useState<string>('');
  const [scheduleItems, setScheduleItems] = useState<
    Array<{ ingredientId: number; ingredientCode: string; ingredientName: string; unit: string; quantity: string }>
  >([]);
  const [submittingSchedule, setSubmittingSchedule] = useState<boolean>(false);

  const loadAvailabilities = async () => {
    try {
      setLoadingAvail(true);
      setError(null);
      const data = await reservationService.getAvailability(selectedWeekStart);
      setAvailabilities(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải bảng tồn kho khả dụng theo tuần.'));
    } finally {
      setLoadingAvail(false);
    }
  };

  const loadReservations = async () => {
    try {
      setLoadingRes(true);
      setError(null);
      const data = await reservationService.getReservations({
        keyword: resKeyword.trim() || undefined,
        status: resStatus ? (resStatus as ReservationStatus) : undefined,
        weekStart: resWeekFilter || undefined,
        page,
        size: resPageSize,
      });
      setReservations(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalResElements(data.totalElements ?? (data.content?.length || 0));
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải danh sách lịch sử giữ kho.'));
    } finally {
      setLoadingRes(false);
    }
  };

  useEffect(() => {
    loadAvailabilities();
  }, [selectedWeekStart]);

  useEffect(() => {
    loadReservations();
  }, [resStatus, resWeekFilter, resKeyword, page, resPageSize]);

  const filteredAvailabilities = availabilities.filter((a) => {
    if (!availKeyword.trim()) return true;
    const kw = availKeyword.toLowerCase();
    return a.ingredientName.toLowerCase().includes(kw) || a.ingredientCode.toLowerCase().includes(kw);
  });

  const {
    currentPage: availPage,
    setCurrentPage: setAvailPage,
    pageSize: availPageSize,
    setPageSize: setAvailPageSize,
    paginatedItems: paginatedAvailabilities,
    totalItems: totalAvailItems,
  } = usePagination(filteredAvailabilities, 10);

  useEffect(() => {
    setAvailPage(1);
  }, [availKeyword, selectedWeekStart, setAvailPage]);

  const openScheduleModal = async () => {
    const shortages = availabilities
      .filter((a) => (a.needToPurchase ?? 0) > 0)
      .map((a) => ({
        ingredientId: a.ingredientId,
        ingredientCode: a.ingredientCode,
        ingredientName: a.ingredientName,
        unit: a.unit,
        quantity: String(a.needToPurchase ?? 0),
      }));

    if (shortages.length === 0) {
      showToast(`Tuần ${selectedWeekStart} hiện không có nguyên liệu nào cần mua thêm.`, 'info');
      return;
    }

    setScheduleItems(shortages);
    setSchedulePlannedDate(selectedWeekStart);
    setScheduleNote(`Lập lịch nhập dự kiến cho tuần ${selectedWeekStart} -> ${addDaysIso(selectedWeekStart, 6)}`);
    setShowScheduleModal(true);

    try {
      const supList = await supplierService.getSuppliers({ active: true });
      setSuppliers(supList);
      if (supList.length > 0 && !scheduleSupplierId) {
        setScheduleSupplierId(supList[0].id);
      }
    } catch {
      showToast('Không thể tải danh sách nhà cung cấp.', 'error');
    }
  };

  const handleConfirmSchedulePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleSupplierId) {
      showToast('Vui lòng chọn nhà cung cấp.', 'error');
      return;
    }
    const validItems = scheduleItems
      .map((it) => ({ ingredientId: it.ingredientId, quantity: Number(it.quantity), note: it.unit }))
      .filter((it) => !Number.isNaN(it.quantity) && it.quantity > 0);
    if (validItems.length === 0) {
      showToast('Vui lòng nhập ít nhất 1 nguyên liệu với số lượng > 0.', 'error');
      return;
    }

    try {
      setSubmittingSchedule(true);
      const created = await reservationService.schedulePurchase({
        weekStart: selectedWeekStart,
        supplierId: Number(scheduleSupplierId),
        plannedReceiptDate: schedulePlannedDate || selectedWeekStart,
        note: scheduleNote.trim() || undefined,
        items: validItems.map((it) => ({
          ingredientId: it.ingredientId,
          quantity: it.quantity,
        })),
      });
      showToast(`Đã lập phiếu nhập nháp ${created.code} cho tuần ${selectedWeekStart}!`, 'success');
      setShowScheduleModal(false);
      await loadAvailabilities();
      navigate(`/admin/inventory/receipts/${created.id}`);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể lập lịch nhập kho tuần.'), 'error');
    } finally {
      setSubmittingSchedule(false);
    }
  };

  const needPurchaseCount = availabilities.filter((a) => (a.needToPurchase ?? 0) > 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight flex items-center gap-2.5">
            <Lock className="h-6 w-6 text-amber-700" />
            <span>Giữ Kho & Phân Bổ Nhu Cầu Theo Tuần</span>
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Theo dõi giữ chỗ vật lý tuần hiện tại, cam kết đặt tiệc các tuần sau (WEEKLY_COMMITTED) và lập kế hoạch nhập hàng tuần.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openScheduleModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-800 transition-colors cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>
              Lập lịch nhập kho hàng tuần{needPurchaseCount > 0 ? ` (${needPurchaseCount})` : ''}
            </span>
          </button>

          <div className="flex items-center gap-1 rounded-xl bg-stone-100 p-1 border border-stone-200 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('availability')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'availability'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Khả dụng & Kế hoạch tuần
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reservations')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'reservations'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Nhật ký giữ kho ({totalResElements})
            </button>
          </div>
        </div>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={activeTab === 'availability' ? loadAvailabilities : loadReservations}
        />
      )}

      {activeTab === 'availability' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  value={availKeyword}
                  onChange={(e) => setAvailKeyword(e.target.value)}
                  placeholder="Tìm mã hoặc tên nguyên liệu..."
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/70 pl-9 pr-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:border-amber-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-amber-700" />
                <select
                  aria-label="Chọn tuần"
                  value={selectedWeekStart}
                  onChange={(e) => setSelectedWeekStart(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs font-semibold text-stone-800 focus:border-amber-600 focus:bg-white focus:outline-none"
                >
                  {weekOptions.map((w) => (
                    <option key={w.start} value={w.start}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={loadAvailabilities}
              disabled={loadingAvail}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingAvail ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>

          {loadingAvail ? (
            <LoadingState label="Đang tổng hợp tồn kho & giữ chỗ theo tuần..." />
          ) : (
            <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold">
                    <tr>
                      <th className="px-4 py-3">Nguyên liệu</th>
                      <th className="px-4 py-3 text-right">Tồn thực tế</th>
                      <th className="px-4 py-3 text-right">Đang giữ tuần này</th>
                      <th className="px-4 py-3 text-right">Đã đặt các tuần sau</th>
                      <th className="px-4 py-3 text-right">Đã nhập dự kiến tuần</th>
                      <th className="px-4 py-3 text-right">Cần mua thêm tuần này</th>
                      <th className="px-4 py-3 text-right">Hạn mức tuần</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {paginatedAvailabilities.map((item) => {
                      const needBuy = item.needToPurchase ?? 0;
                      const isCurrentWeek = selectedWeekStart === weekOptions[0].start;
                      const displayedWeekReserved = isCurrentWeek
                        ? (item.currentWeekReserved ?? item.reservedStock)
                        : item.reservedStock;

                      return (
                        <tr key={item.ingredientId} className="hover:bg-stone-50/60 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-bold text-stone-900">{item.ingredientName}</p>
                            <p className="text-[11px] font-mono text-stone-500">
                              {item.ingredientCode} • ĐVT: {item.unit}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums font-medium text-stone-700">
                            {formatQuantity(item.physicalStock)} {item.unit}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums font-semibold text-amber-700">
                            {displayedWeekReserved > 0 ? `+${formatQuantity(displayedWeekReserved)}` : '0'} {item.unit}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums font-semibold text-indigo-700">
                            {(item.futureWeeksReserved ?? 0) > 0
                              ? `${formatQuantity(item.futureWeeksReserved ?? 0)} ${item.unit}`
                              : `0 ${item.unit}`}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums font-semibold text-sky-700">
                            {(item.plannedReceiptQty ?? 0) > 0
                              ? `${formatQuantity(item.plannedReceiptQty ?? 0)} ${item.unit}`
                              : `0 ${item.unit}`}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {needBuy > 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
                                <AlertTriangle className="h-3 w-3" />
                                {formatQuantity(needBuy)} {item.unit}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" /> Đủ
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-stone-500">
                            {item.weeklySupplyCapacity != null
                              ? `${formatQuantity(item.weeklySupplyCapacity)} ${item.unit}`
                              : 'Không giới hạn'}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredAvailabilities.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-stone-400">
                          Không tìm thấy nguyên liệu phù hợp.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {totalAvailItems > 0 && (
                <div className="p-3 border-t border-stone-100">
                  <Pagination
                    currentPage={availPage}
                    totalItems={totalAvailItems}
                    pageSize={availPageSize}
                    onPageChange={setAvailPage}
                    onPageSizeChange={(sz) => {
                      setAvailPageSize(sz);
                      setAvailPage(1);
                    }}
                    itemLabel="nguyên liệu"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[200px] max-w-xs flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  value={resKeyword}
                  onChange={(e) => {
                    setResKeyword(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Tìm mã đơn hoặc tên khách..."
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/70 pl-9 pr-3 py-2 text-xs text-stone-800 focus:border-amber-600 focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={resStatus}
                onChange={(e) => {
                  setResStatus(e.target.value as ReservationStatus | '');
                  setPage(0);
                }}
                className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs font-semibold text-stone-700 focus:border-amber-600 focus:bg-white focus:outline-none"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="ACTIVE">Đang giữ (15p)</option>
                <option value="WEEKLY_COMMITTED">Đã cam kết tuần sau</option>
                <option value="CONSUMED">Đã trừ kho (Trong tuần)</option>
                <option value="FULFILLED">Đã xuất dùng tiệc</option>
                <option value="RELEASED">Đã giải phóng</option>
                <option value="EXPIRED">Đã hết hạn (15p)</option>
              </select>

              <select
                value={resWeekFilter}
                onChange={(e) => {
                  setResWeekFilter(e.target.value);
                  setPage(0);
                }}
                className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs font-semibold text-stone-700 focus:border-amber-600 focus:bg-white focus:outline-none"
              >
                <option value="">Tất cả các tuần</option>
                {weekOptions.map((w) => (
                  <option key={w.start} value={w.start}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={loadReservations}
              disabled={loadingRes}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingRes ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>

          {loadingRes ? (
            <LoadingState label="Đang tải danh sách lịch sử giữ kho..." />
          ) : (
            <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold">
                    <tr>
                      <th className="px-4 py-3">Mã đơn hàng</th>
                      <th className="px-4 py-3">Khách hàng / Tuần tiệc</th>
                      <th className="px-4 py-3">Trạng thái giữ</th>
                      <th className="px-4 py-3">Nguyên liệu giữ</th>
                      <th className="px-4 py-3">Thời điểm tạo & Hạn</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {reservations.map((res) => {
                      const meta = RESERVATION_STATUS_META[res.status] ?? {
                        label: res.status,
                        badgeClass: 'bg-stone-100 text-stone-600 border-stone-200',
                      };
                      const isActive = res.status === 'ACTIVE';
                      const isWeekly = res.status === 'WEEKLY_COMMITTED';
                      const isFulfilled = res.status === 'FULFILLED' || res.status === 'CONSUMED';

                      return (
                        <tr key={res.id} className="hover:bg-stone-50/60 transition-colors">
                          <td className="px-4 py-3 font-mono font-bold text-stone-900">
                            {res.orderCode || `#${res.orderId}`}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-stone-800">{res.customerName || 'Khách hàng'}</p>
                            {res.eventWeekStart && res.eventWeekEnd && (
                              <p className="text-[11px] text-stone-500 font-mono">
                                Tuần: {res.eventWeekStart} → {res.eventWeekEnd}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${meta.badgeClass}`}
                            >
                              {isActive ? (
                                <Calendar className="h-3 w-3" />
                              ) : isWeekly ? (
                                <CalendarClock className="h-3 w-3" />
                              ) : isFulfilled ? (
                                <PackageCheck className="h-3 w-3" />
                              ) : res.status === 'RELEASED' ? (
                                <Unlock className="h-3 w-3" />
                              ) : (
                                <XCircle className="h-3 w-3" />
                              )}
                              <span>{meta.label}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5 max-w-sm">
                              {res.items.map((it) => (
                                <span
                                  key={it.id}
                                  className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-0.5 text-[11px] text-stone-700 font-medium border border-stone-200/70"
                                >
                                  <span>{it.ingredientName}:</span>
                                  <strong className="text-stone-900">
                                    {formatQuantity(it.reservedQuantity ?? it.quantity ?? 0)} {it.unit}
                                  </strong>
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[11px] text-stone-600 tabular-nums">
                            <p>Tạo: {formatDateTimeVn(res.createdAt)}</p>
                            {isActive && <p className="text-amber-700 font-semibold">Hạn: {formatDateTimeVn(res.expiresAt)}</p>}
                            {res.releasedAt && <p className="text-stone-500">Hủy: {formatDateTimeVn(res.releasedAt)}</p>}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {res.orderId && (
                              <Link
                                to={`/admin/orders/${res.orderId}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                              >
                                <span>Xem đơn</span>
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {reservations.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-stone-400">
                          Không tìm thấy phiên giữ kho nào khớp với bộ lọc.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {totalPages > 0 && (
                <div className="p-3 border-t border-stone-100">
                  <Pagination
                    currentPage={page + 1}
                    totalItems={totalResElements}
                    pageSize={resPageSize}
                    onPageChange={(nextOneBased) => setPage(nextOneBased - 1)}
                    onPageSizeChange={(sz) => {
                      setResPageSize(sz);
                      setPage(0);
                    }}
                    itemLabel="phiên giữ kho"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal Lập lịch nhập kho hàng tuần */}
      {showScheduleModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4">
            <form
              onSubmit={handleConfirmSchedulePurchase}
              className="w-full max-w-2xl rounded-2xl border border-stone-200 bg-white shadow-2xl overflow-hidden text-xs"
            >
              <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 bg-stone-50">
                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    Lập lịch nhập kho hàng tuần
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    Tạo phiếu nhập bản nháp (DRAFT) cho tuần {selectedWeekStart} → {addDaysIso(selectedWeekStart, 6)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-200 hover:text-stone-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      Nhà cung cấp <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={scheduleSupplierId}
                      onChange={(e) => setScheduleSupplierId(e.target.value ? Number(e.target.value) : '')}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-semibold text-stone-900 focus:border-amber-600 focus:outline-none"
                    >
                      <option value="">-- Chọn nhà cung cấp --</option>
                      {suppliers.map((sup) => (
                        <option key={sup.id} value={sup.id}>
                          {sup.code} - {sup.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      Ngày dự kiến nhập hàng
                    </label>
                    <input
                      type="date"
                      value={schedulePlannedDate}
                      onChange={(e) => setSchedulePlannedDate(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-medium text-stone-900 focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Ghi chú phiếu nhập</label>
                  <input
                    type="text"
                    value={scheduleNote}
                    onChange={(e) => setScheduleNote(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <div className="border border-stone-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold">
                      <tr>
                        <th className="px-3 py-2">Nguyên liệu cần mua thêm</th>
                        <th className="px-3 py-2 text-right">Số lượng đặt nhập</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {scheduleItems.map((it, idx) => (
                        <tr key={it.ingredientId}>
                          <td className="px-3 py-2 font-semibold text-stone-800">
                            {it.ingredientName}{' '}
                            <span className="font-mono text-[11px] text-stone-500">({it.ingredientCode})</span>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0.001"
                                step="0.001"
                                value={it.quantity}
                                onChange={(e) => {
                                  const next = [...scheduleItems];
                                  next[idx] = { ...next[idx], quantity: e.target.value };
                                  setScheduleItems(next);
                                }}
                                className="w-28 rounded-lg border border-stone-300 px-2.5 py-1 text-right font-semibold tabular-nums focus:border-amber-600 focus:outline-none"
                              />
                              <span className="text-stone-500">{it.unit}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-stone-200 px-6 py-4 bg-stone-50">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={submittingSchedule}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50 cursor-pointer"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>{submittingSchedule ? 'Đang tạo...' : 'Tạo phiếu nhập dự kiến (DRAFT)'}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};
