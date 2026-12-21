import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  PackageCheck,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  X,
  Send,
  Ban,
  Eye,
  Layers,
} from 'lucide-react';
import {
  StockExportIngredientsField,
  type StockExportFormItem,
} from '../../components/common/StockExportIngredientsField';
import {
  StockExportOrderField,
  toVnDateTimeLocalInput,
  type StockExportMode,
} from '../../components/common/StockExportOrderField';
import {
  stockExportService,
  type EligibleOrderForExportDto,
  type StockExportRequestDto,
  type StockExportRequestStatus,
} from '../../services/stockExportService';
import type { IngredientDto } from '../../services/types';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';
import { formatDateTimeVn, formatQuantity } from '../../hooks/useFormatters';
import { Pagination, usePagination } from '../../components/common/Pagination';
import { MultiSelect, type MultiSelectOption } from '../../components/arc/multi-select/multi-select';
import {
  DateRangePicker,
  defaultDateRangePresets,
  parseIsoDateRange,
  toIsoDateString,
  type DateRangePreset,
} from '@/components/arc/date-range-picker/date-range-picker';

const addDaysLocal = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const EXPORT_DATE_PRESETS: DateRangePreset[] = [
  defaultDateRangePresets[0],
  { label: 'Ngày mai', range: (t) => ({ start: addDaysLocal(t, 1), end: addDaysLocal(t, 1) }) },
  { label: '7 ngày tới', range: (t) => ({ start: t, end: addDaysLocal(t, 6) }) },
  ...defaultDateRangePresets.slice(1),
];

type ExportDateFilterField = 'NEEDED_AT' | 'ISSUED_AT' | 'CREATED_AT';

function normalizeSearchText(value?: string | null): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function toVnIsoDate(isoDateTime?: string | null): string | null {
  if (!isoDateTime) return null;
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(parsed);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return year && month && day ? `${year}-${month}-${day}` : null;
}

function getRequestPerformers(req: StockExportRequestDto): string[] {
  const seen = new Set<string>();
  const orderedBatches = [...(req.batches || [])].sort((a, b) => (b.batchNo || 0) - (a.batchNo || 0));
  for (const batch of orderedBatches) {
    const issuer = batch.issuedByName?.trim();
    if (issuer) seen.add(issuer);
  }
  const completer = req.completedByName?.trim();
  if (completer) seen.add(completer);
  const requester = req.requestedByName?.trim();
  if (requester) seen.add(requester);
  return Array.from(seen);
}

function getPerformerCellDisplay(req: StockExportRequestDto): { primary: string; secondary?: string } {
  const issuers = new Set<string>();
  const orderedBatches = [...(req.batches || [])].sort((a, b) => (b.batchNo || 0) - (a.batchNo || 0));
  for (const batch of orderedBatches) {
    const issuer = batch.issuedByName?.trim();
    if (issuer) issuers.add(issuer);
  }
  const completer = req.completedByName?.trim();
  if (completer) issuers.add(completer);
  const issuerList = Array.from(issuers);
  const requester = req.requestedByName?.trim();

  if (issuerList.length > 0) {
    return {
      primary: issuerList.join(', '),
      secondary: requester && !issuers.has(requester) ? `Lập phiếu: ${requester}` : 'Xuất kho',
    };
  }
  if (requester) {
    return { primary: requester, secondary: 'Lập phiếu' };
  }
  return { primary: 'Chưa ghi nhận' };
}

const STATUS_META: Record<
  StockExportRequestStatus,
  { label: string; className: string }
> = {
  PENDING: { label: 'Chờ xuất kho', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  IN_PROGRESS: { label: 'Đang xuất nhiều đợt', className: 'bg-sky-50 text-sky-800 border-sky-200' },
  ISSUED_FULL: { label: 'Đã xuất đủ (Chờ xác nhận)', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  ISSUED_SHORT: { label: 'Đã xuất thiếu (Chờ xác nhận)', className: 'bg-orange-50 text-orange-800 border-orange-200' },
  CONFIRMED_FULL: { label: 'Nhân viên xác nhận đủ', className: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  CONFIRMED_SHORT: { label: 'Nhân viên xác nhận thiếu', className: 'bg-rose-50 text-rose-800 border-rose-200' },
  REJECTED: { label: 'Đã từ chối', className: 'bg-stone-100 text-stone-600 border-stone-200' },
  CANCELLED: { label: 'Đã hủy (Theo đơn)', className: 'bg-stone-100 text-stone-500 border-stone-200' },
};

export const AdminStockExportsPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialOrderId = searchParams.get('orderId');
  const initialOrderCode = searchParams.get('orderCode');

  const [requests, setRequests] = useState<StockExportRequestDto[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDto[]>([]);
  const [eligibleOrders, setEligibleOrders] = useState<EligibleOrderForExportDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTokens, setSearchTokens] = useState<string[]>([]);
  const [orderFilter, setOrderFilter] = useState<string>('ALL');
  const [performerFilter, setPerformerFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StockExportRequestStatus | 'ALL'>('ALL');
  const [dateField, setDateField] = useState<ExportDateFilterField>('NEEDED_AT');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Detail modal
  const [selected, setSelected] = useState<StockExportRequestDto | null>(null);

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(Boolean(initialOrderId));
  const [creating, setCreating] = useState(false);
  const [exportMode, setExportMode] = useState<StockExportMode>('ORDER');
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(
    initialOrderId ? Number(initialOrderId) : null
  );
  const [recipientName, setRecipientName] = useState('');
  const [recipientRole, setRecipientRole] = useState('Bếp trưởng / Điều phối');
  const [neededAtLocal, setNeededAtLocal] = useState(() => toVnDateTimeLocalInput());
  const [purpose, setPurpose] = useState(
    initialOrderCode ? `Xuất nguyên liệu phục vụ đơn tiệc ${initialOrderCode}` : ''
  );
  const [createItems, setCreateItems] = useState<StockExportFormItem[]>([]);

  // Issue Batch Modal
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [issuingBatch, setIssuingBatch] = useState(false);
  const [handedOverTo, setHandedOverTo] = useState('');
  const [batchNote, setBatchNote] = useState('');
  const [finalizeAfterBatch, setFinalizeAfterBatch] = useState(false);
  const [batchShortageReason, setBatchShortageReason] = useState('');
  const [batchQtyMap, setBatchQtyMap] = useState<Record<number, string>>({});

  // Complete Modal
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [fulfillmentNote, setFulfillmentNote] = useState('');
  const [completeShortageReason, setCompleteShortageReason] = useState('');

  // Reject Modal
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const applyOrderPrefill = (order: EligibleOrderForExportDto) => {
    setPurpose(`Xuất nguyên liệu phục vụ đơn tiệc ${order.orderCode}`);
    setNeededAtLocal(
      toVnDateTimeLocalInput(order.setupDateTime || order.eventDateTime, order.setupDateTime ? 0 : 2)
    );
    setCreateItems(
      (order.items || [])
        .filter((it) => Number(it.remainingQuantity) > 0)
        .map((it) => ({
          ingredientId: it.ingredientId,
          requestedQuantity: String(Number(it.remainingQuantity)),
          note: '',
        }))
    );
  };

  const handleSelectOrder = (order: EligibleOrderForExportDto | null) => {
    if (!order) {
      setSelectedOrderId(null);
      return;
    }
    setSelectedOrderId(order.orderId);
    applyOrderPrefill(order);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [reqs, ings, eligOrders] = await Promise.all([
        stockExportService.listRequests(),
        ingredients.length ? Promise.resolve(ingredients) : stockExportService.getActiveIngredients(),
        Promise.resolve(stockExportService.getEligibleOrders?.()).catch(() => []),
      ]);
      setRequests(reqs || []);
      setEligibleOrders(eligOrders || []);
      if (!ingredients.length) {
        setIngredients(ings || []);
      }
      if (initialOrderId && createItems.length === 0) {
        const matched = (eligOrders || []).find((o) => o.orderId === Number(initialOrderId));
        if (matched) {
          setSelectedOrderId(matched.orderId);
          applyOrderPrefill(matched);
        }
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tải danh sách yêu cầu xuất kho'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const distinctOrderCodes = useMemo(() => {
    const codes = new Set<string>();
    for (const req of requests) {
      const code = req.orderCodeSnapshot?.trim();
      if (code) codes.add(code);
    }
    return Array.from(codes).sort((a, b) => b.localeCompare(a));
  }, [requests]);

  const distinctPerformers = useMemo(() => {
    const performers = new Set<string>();
    for (const req of requests) {
      for (const name of getRequestPerformers(req)) {
        performers.add(name);
      }
    }
    return Array.from(performers).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [requests]);

  const searchOptions = useMemo<MultiSelectOption[]>(() => {
    const recipients = new Set<string>();
    for (const req of requests) {
      const name = req.recipientName?.trim();
      if (name) recipients.add(name);
    }
    return [
      ...requests.map((r) => ({
        value: `REQ:${r.code}`,
        label: r.code,
        meta: 'Phiếu xuất',
        keywords: r.purpose || '',
      })),
      ...distinctOrderCodes.map((code) => ({ value: `ORD:${code}`, label: code, meta: 'Đơn tiệc' })),
      ...Array.from(recipients)
        .sort((a, b) => a.localeCompare(b, 'vi'))
        .map((name) => ({ value: `REC:${name}`, label: name, meta: 'Người nhận' })),
    ];
  }, [requests, distinctOrderCodes]);

  const tokensOf = (prefix: string) =>
    searchTokens.filter((t) => t.startsWith(prefix)).map((t) => t.slice(prefix.length));

  const filteredRequests = useMemo(() => {
    const selectedRequestCodes = tokensOf('REQ:');
    const selectedOrderCodes = tokensOf('ORD:');
    const selectedRecipients = tokensOf('REC:');

    return requests.filter((req) => {
      if (statusFilter !== 'ALL' && req.status !== statusFilter) {
        return false;
      }

      if (orderFilter === 'WITH_ORDER') {
        if (!req.orderId && !req.orderCodeSnapshot) return false;
      } else if (orderFilter === 'STANDALONE') {
        if (req.orderId || req.orderCodeSnapshot) return false;
      } else if (orderFilter.startsWith('ORDER:')) {
        const targetCode = orderFilter.slice('ORDER:'.length);
        if ((req.orderCodeSnapshot || '') !== targetCode) return false;
      }

      const reqPerformers = getRequestPerformers(req);
      if (selectedRequestCodes.length > 0 && !selectedRequestCodes.includes(req.code)) {
        return false;
      }
      if (selectedOrderCodes.length > 0 && !selectedOrderCodes.includes(req.orderCodeSnapshot || '')) {
        return false;
      }
      if (selectedRecipients.length > 0 && !selectedRecipients.includes((req.recipientName || '').trim())) {
        return false;
      }
      if (performerFilter !== 'ALL' && !reqPerformers.includes(performerFilter)) {
        return false;
      }

      if (fromDate || toDate) {
        let candidateDates: Array<string | null> = [];
        if (dateField === 'NEEDED_AT') {
          candidateDates = [toVnIsoDate(req.neededAt)];
        } else if (dateField === 'CREATED_AT') {
          candidateDates = [toVnIsoDate(req.createdAt)];
        } else {
          candidateDates = [
            ...(req.batches || []).map((b) => toVnIsoDate(b.issuedAt)),
            toVnIsoDate(req.completedAt),
          ];
        }
        const validDates = candidateDates.filter((d): d is string => Boolean(d));
        if (validDates.length === 0) return false;
        const matchedDate = validDates.some(
          (d) => (!fromDate || d >= fromDate) && (!toDate || d <= toDate)
        );
        if (!matchedDate) return false;
      }

      return true;
    });
  }, [requests, searchTokens, orderFilter, performerFilter, statusFilter, dateField, fromDate, toDate]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    paginatedItems: paginatedRequests,
    totalItems,
  } = usePagination(filteredRequests, 10);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTokens, orderFilter, performerFilter, statusFilter, dateField, fromDate, toDate, setCurrentPage]);

  const hasActiveFilters =
    searchTokens.length > 0 ||
    orderFilter !== 'ALL' ||
    performerFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    fromDate !== '' ||
    toDate !== '';

  const resetAllFilters = () => {
    setSearchTokens([]);
    setOrderFilter('ALL');
    setPerformerFilter('ALL');
    setStatusFilter('ALL');
    setDateField('NEEDED_AT');
    setFromDate('');
    setToDate('');
  };

  const openDetail = async (id: number) => {
    try {
      const detail = await stockExportService.getById(id);
      setSelected(detail);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tải chi tiết phiếu xuất kho'), 'error');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = createItems
      .filter((it) => it.ingredientId > 0 && Number(it.requestedQuantity) > 0)
      .map((it) => ({
        ingredientId: it.ingredientId,
        requestedQuantity: Number(it.requestedQuantity),
        note: it.note.trim() || undefined,
      }));
    if (exportMode === 'ORDER' && !selectedOrderId) {
      showToast('Vui lòng chọn đơn đặt tiệc cần xuất kho hoặc chuyển sang Xuất lẻ nội bộ.', 'error');
      return;
    }
    if (validItems.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 nguyên liệu với số lượng > 0.', 'error');
      return;
    }
    try {
      setCreating(true);
      const isoNeeded = `${neededAtLocal}:00+07:00`;
      const created = await stockExportService.createRequest({
        orderId: exportMode === 'ORDER' && selectedOrderId ? selectedOrderId : undefined,
        recipientName: recipientName.trim(),
        recipientRole: recipientRole.trim() || undefined,
        purpose: purpose.trim(),
        neededAt: isoNeeded,
        items: validItems,
      });
      showToast(`Đã tạo phiếu xuất kho ${created.code}`, 'success');
      setShowCreateModal(false);
      setRecipientName('');
      setPurpose('');
      setSelectedOrderId(null);
      setCreateItems([]);
      loadData();
      setSelected(created);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tạo phiếu yêu cầu xuất kho'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const openIssueBatchModal = (req: StockExportRequestDto) => {
    setHandedOverTo(req.recipientName);
    setBatchNote('');
    setFinalizeAfterBatch(false);
    setBatchShortageReason('');
    const initMap: Record<number, string> = {};
    req.items.forEach((it) => {
      const suggested = Math.max(0, Math.min(it.remainingQuantity, it.currentStock));
      initMap[it.ingredientId] = suggested > 0 ? String(suggested) : '';
    });
    setBatchQtyMap(initMap);
    setShowBatchModal(true);
  };

  const handleIssueBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const batchItems = selected.items
      .map((it) => ({
        ingredientId: it.ingredientId,
        quantity: Number(batchQtyMap[it.ingredientId] || 0),
      }))
      .filter((it) => it.quantity > 0);

    if (batchItems.length === 0) {
      showToast('Vui lòng nhập số lượng xuất cho ít nhất 1 nguyên liệu.', 'error');
      return;
    }
    try {
      setIssuingBatch(true);
      const updated = await stockExportService.issueBatch(selected.id, {
        handedOverTo: handedOverTo.trim(),
        note: batchNote.trim() || undefined,
        finalizeAfterBatch,
        shortageReason: finalizeAfterBatch && batchShortageReason.trim() ? batchShortageReason.trim() : undefined,
        items: batchItems,
      });
      setSelected(updated);
      setShowBatchModal(false);
      showToast(`Đã ghi nhận đợt xuất kho #${updated.exportBatchCount} cho ${updated.code}`, 'success');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể xuất kho đợt này'), 'error');
    } finally {
      setIssuingBatch(false);
    }
  };

  const hasShortageOnSelected = useMemo(() => {
    if (!selected) return false;
    return selected.items.some((it) => Number(it.issuedQuantity) < Number(it.requestedQuantity));
  }, [selected]);

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (hasShortageOnSelected && !completeShortageReason.trim()) {
      showToast('Phiếu xuất còn thiếu so với yêu cầu, vui lòng nhập lý do thiếu hàng.', 'error');
      return;
    }
    try {
      setCompleting(true);
      const updated = await stockExportService.completeIssuance(selected.id, {
        fulfillmentNote: fulfillmentNote.trim() || undefined,
        shortageReason: hasShortageOnSelected ? completeShortageReason.trim() : undefined,
      });
      setSelected(updated);
      setShowCompleteModal(false);
      setFulfillmentNote('');
      setCompleteShortageReason('');
      showToast(`Đã chốt hoàn tất phiếu ${updated.code}`, 'success');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể chốt hoàn tất phiếu xuất kho'), 'error');
    } finally {
      setCompleting(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !rejectReason.trim()) return;
    try {
      setRejecting(true);
      const updated = await stockExportService.rejectRequest(selected.id, rejectReason.trim());
      setSelected(updated);
      setShowRejectModal(false);
      setRejectReason('');
      showToast(`Đã từ chối phiếu ${updated.code}`, 'info');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể từ chối phiếu'), 'error');
    } finally {
      setRejecting(false);
    }
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 flex items-center gap-2.5">
            <PackageCheck className="h-7 w-7 text-amber-700" />
            Quản lý Yêu cầu & Xuất kho theo đợt
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Kiểm soát rõ xuất cho ai, thời điểm cần, hỗ trợ xuất nhiều đợt, ghi nhận thiếu hàng và đối soát xác nhận từ nhân viên.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Lập phiếu xuất kho</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <div className="flex-1 min-w-[260px]">
            <MultiSelect
              searchable
              label="Tìm phiếu, đơn tiệc, người nhận"
              options={searchOptions}
              value={searchTokens}
              onValueChange={setSearchTokens}
              placeholder="Tìm mã phiếu, mã đơn tiệc, người nhận, mục đích..."
              searchPlaceholder="Tìm mã phiếu, mã đơn tiệc, người nhận, mục đích..."
              emptyText="Không có kết quả phù hợp"
              maxVisible={4}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Lọc theo đơn tiệc"
              value={orderFilter}
              onChange={(e) => setOrderFilter(e.target.value)}
              className="px-3.5 py-2 text-xs rounded-xl border border-stone-200 bg-white font-medium text-stone-700 focus:outline-none focus:border-amber-600 max-w-[220px] truncate shadow-xs"
            >
              <option value="ALL">Tất cả đơn tiệc</option>
              <option value="WITH_ORDER">Phiếu gắn đơn tiệc</option>
              <option value="STANDALONE">Xuất lẻ nội bộ</option>
            </select>

            <select
              aria-label="Lọc theo người thực hiện"
              value={performerFilter}
              onChange={(e) => setPerformerFilter(e.target.value)}
              className="px-3.5 py-2 text-xs rounded-xl border border-stone-200 bg-white font-medium text-stone-700 focus:outline-none focus:border-amber-600 max-w-[210px] truncate shadow-xs"
            >
              <option value="ALL">Tất cả người thực hiện</option>
              {distinctPerformers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StockExportRequestStatus | 'ALL')}
              className="px-3.5 py-2 text-xs rounded-xl border border-stone-200 bg-white font-medium text-stone-700 focus:outline-none focus:border-amber-600 shadow-xs"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PENDING">Chờ xuất kho</option>
              <option value="IN_PROGRESS">Đang xuất nhiều đợt</option>
              <option value="ISSUED_FULL">Đã xuất đủ</option>
              <option value="ISSUED_SHORT">Đã xuất thiếu</option>
              <option value="CONFIRMED_FULL">Nhân viên xác nhận đủ</option>
              <option value="CONFIRMED_SHORT">Nhân viên xác nhận thiếu</option>
              <option value="REJECTED">Đã từ chối</option>
              <option value="CANCELLED">Đã hủy theo đơn</option>
            </select>

            <button
              type="button"
              onClick={loadData}
              className="p-2 text-stone-500 hover:text-stone-900 rounded-xl hover:bg-stone-100 transition-colors border border-stone-200 bg-white shadow-xs cursor-pointer"
              title="Làm mới danh sách"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-amber-700' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-stone-100 text-xs text-stone-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-stone-500">Lọc theo ngày:</span>
            <select
              aria-label="Tiêu chí ngày lọc"
              value={dateField}
              onChange={(e) => setDateField(e.target.value as ExportDateFilterField)}
              className="px-3 py-1.5 text-xs rounded-xl border border-stone-200 bg-white font-medium text-stone-700 focus:outline-none focus:border-amber-600 shadow-xs"
            >
              <option value="NEEDED_AT">Ngày cần xuất</option>
              <option value="ISSUED_AT">Ngày xuất đợt</option>
              <option value="CREATED_AT">Ngày lập phiếu</option>
            </select>
            <DateRangePicker
              label="Khoảng ngày xuất kho"
              placeholder="Chọn khoảng ngày"
              presets={EXPORT_DATE_PRESETS}
              value={parseIsoDateRange(fromDate, toDate)}
              onChange={(range) => {
                setFromDate(toIsoDateString(range.start));
                setToDate(toIsoDateString(range.end));
              }}
            />
          </div>

          <div className="ml-auto flex items-center gap-3">
            {!loading && requests.length > 0 && (
              <span className="text-[11px] text-stone-500 tabular-nums">
                Hiển thị {filteredRequests.length} / {requests.length} phiếu
              </span>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-3.5 px-4 whitespace-nowrap">Mã phiếu</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Người / Bộ phận nhận</th>
                <th className="py-3.5 px-4">Mục đích & Đơn tiệc</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Người thực hiện</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Thời điểm cần</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Số đợt xuất</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Trạng thái</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-stone-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-amber-700 mb-2" />
                    Đang tải danh sách phiếu xuất kho...
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-stone-400">
                    Chưa có phiếu yêu cầu xuất kho nào phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedRequests.map((r) => {
                  const meta = STATUS_META[r.status] || {
                    label: r.status,
                    className: 'bg-stone-100 text-stone-700 border-stone-200',
                  };
                  const performer = getPerformerCellDisplay(r);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => openDetail(r.id)}
                      className="hover:bg-amber-50/30 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-stone-900 whitespace-nowrap">
                        {r.code}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-stone-900">{r.recipientName}</div>
                        {r.recipientRole && (
                          <div className="text-[11px] text-stone-500">{r.recipientRole}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-medium text-stone-800 line-clamp-1">{r.purpose}</div>
                        {r.orderCodeSnapshot ? (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold tabular-nums">
                            Đơn: {r.orderCodeSnapshot}
                          </span>
                        ) : (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[10px] font-medium">
                            Xuất lẻ nội bộ
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-stone-800">{performer.primary}</div>
                        {performer.secondary && (
                          <div className="text-[11px] text-stone-500">{performer.secondary}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-stone-600 tabular-nums whitespace-nowrap">
                        {formatDateTimeVn(r.neededAt)}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stone-100 text-stone-800 font-bold tabular-nums">
                          <Layers className="h-3 w-3 text-amber-700" />
                          {r.exportBatchCount} đợt
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.className}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openDetail(r.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-amber-50 hover:border-amber-300 text-xs font-semibold text-stone-800 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-amber-700" />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredRequests.length > 0 && (
          <div className="p-4 border-t border-stone-100">
            <Pagination
              currentPage={currentPage}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 20, 50]}
              itemLabel="phiếu xuất kho"
            />
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900">Lập phiếu yêu cầu xuất kho mới</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              <StockExportOrderField
                mode={exportMode}
                onModeChange={setExportMode}
                orders={eligibleOrders}
                selectedOrderId={selectedOrderId}
                onSelectOrder={handleSelectOrder}
                onResetOrderItems={applyOrderPrefill}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Người nhận hàng *</label>
                  <input
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="VD: Nguyễn Văn Bếp"
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 focus:border-amber-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Bộ phận / Vai trò</label>
                  <input
                    value={recipientRole}
                    onChange={(e) => setRecipientRole(e.target.value)}
                    placeholder="VD: Tổ bếp nóng"
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Thời điểm cần xuất *</label>
                  <input
                    type="datetime-local"
                    required
                    value={neededAtLocal}
                    onChange={(e) => setNeededAtLocal(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 focus:border-amber-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Mục đích xuất kho *</label>
                  <input
                    required
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="VD: Xuất chế biến tiệc tối 30 bàn"
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>

              <StockExportIngredientsField
                ingredients={ingredients}
                items={createItems}
                onChange={setCreateItems}
                label="Danh sách nguyên liệu yêu cầu *"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-stone-200 flex justify-end gap-2 bg-stone-50">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-200/70 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {creating ? 'Đang lưu...' : 'Tạo phiếu xuất kho'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Detail Modal */}
      {selected && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold text-base text-stone-900">{selected.code}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      STATUS_META[selected.status]?.className || 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {STATUS_META[selected.status]?.label || selected.status}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Nhận bởi: <strong className="text-stone-800">{selected.recipientName}</strong> ({selected.recipientRole || 'Nhân sự'}) • Cần lúc:{' '}
                  <strong className="text-stone-800">{formatDateTimeVn(selected.neededAt)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs flex-1">
              <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5 space-y-1">
                <div><strong>Mục đích:</strong> {selected.purpose}</div>
                {selected.shortageReason && (
                  <div className="text-orange-800">
                    <strong>Lý do xuất thiếu:</strong> {selected.shortageReason}
                  </div>
                )}
                {selected.rejectedReason && (
                  <div className="text-rose-700">
                    <strong>Lý do từ chối:</strong> {selected.rejectedReason}
                  </div>
                )}
                {selected.employeeConfirmedStatus && (
                  <div className="text-emerald-800">
                    <strong>Xác nhận từ nhân viên ({selected.employeeConfirmedByName}):</strong>{' '}
                    {selected.employeeConfirmedStatus} {selected.employeeConfirmNote ? `— "${selected.employeeConfirmNote}"` : ''}
                  </div>
                )}
              </div>

              {/* Items Progress Table */}
              <div className="border border-stone-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Nguyên liệu</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Tồn kho hiện tại</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Yêu cầu</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Đã xuất</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Còn lại</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {selected.items.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2.5 px-3 font-semibold text-stone-900">
                          {it.ingredientName}{' '}
                          <span className="text-stone-400 font-normal">({it.ingredientCode})</span>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                          {formatQuantity(it.currentStock)} {it.unit}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap">
                          {formatQuantity(it.requestedQuantity)} {it.unit}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                          {formatQuantity(it.issuedQuantity)} {it.unit}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-800 tabular-nums whitespace-nowrap">
                          {formatQuantity(it.remainingQuantity)} {it.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Batch History */}
              <div className="space-y-2.5">
                <h4 className="font-bold text-stone-900 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-amber-700" />
                  Lịch sử các đợt xuất kho ({selected.batches.length} đợt)
                </h4>
                {selected.batches.length === 0 ? (
                  <p className="text-stone-400 italic">Chưa có đợt xuất kho nào được thực hiện.</p>
                ) : (
                  <div className="space-y-2">
                    {selected.batches.map((b) => (
                      <div key={b.id} className="rounded-xl border border-stone-200 p-3 bg-stone-50/50 space-y-1.5">
                        <div className="flex items-center justify-between font-bold text-stone-900">
                          <span>Đợt {b.batchNo} • Bàn giao cho: {b.handedOverTo}</span>
                          <span className="text-[11px] font-normal text-stone-500">
                            {b.issuedByName} • {formatDateTimeVn(b.issuedAt)}
                          </span>
                        </div>
                        {b.note && <p className="text-[11px] text-stone-600">Ghi chú: {b.note}</p>}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {b.items.map((bi) => (
                            <span
                              key={bi.id}
                              className="px-2 py-0.5 rounded-lg bg-white border border-stone-200 text-[11px] font-semibold text-stone-800 tabular-nums"
                            >
                              {bi.ingredientName}: {formatQuantity(bi.quantity)} {bi.unit}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Admin Action Footer */}
            {(selected.status === 'PENDING' || selected.status === 'IN_PROGRESS') && (
              <div className="px-5 py-3.5 border-t border-stone-200 bg-stone-50 flex flex-wrap items-center justify-end gap-2">
                {selected.exportBatchCount === 0 && (
                  <button
                    type="button"
                    onClick={() => setShowRejectModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>Từ chối phiếu</span>
                  </button>
                )}

                {selected.exportBatchCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCompleteModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Chốt hoàn tất phiếu</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openIssueBatchModal(selected)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Xuất đợt #{selected.exportBatchCount + 1}</span>
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Issue Batch Modal */}
      {showBatchModal && selected && createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 p-4">
          <form
            onSubmit={handleIssueBatchSubmit}
            className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-bold text-stone-900">
                Xuất kho Đợt #{selected.exportBatchCount + 1} — {selected.code}
              </h3>
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-stone-700 mb-1">Người nhận bàn giao *</label>
                <input
                  required
                  value={handedOverTo}
                  onChange={(e) => setHandedOverTo(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 focus:border-amber-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-700 mb-1">Ghi chú đợt xuất</label>
                <input
                  value={batchNote}
                  onChange={(e) => setBatchNote(e.target.value)}
                  placeholder="VD: Giao trước đợt 1 cho bếp sơ chế"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 focus:border-amber-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto border border-stone-200 rounded-xl p-3">
              {selected.items.map((it) => (
                <div key={it.ingredientId} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-stone-900 truncate">{it.ingredientName}</div>
                    <div className="text-[11px] text-stone-500">
                      Còn cần: {formatQuantity(it.remainingQuantity)} {it.unit} • Tồn kho: {formatQuantity(it.currentStock)} {it.unit}
                    </div>
                  </div>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    value={batchQtyMap[it.ingredientId] || ''}
                    onChange={(e) => setBatchQtyMap((prev) => ({ ...prev, [it.ingredientId]: e.target.value }))}
                    placeholder="0"
                    className="w-28 rounded-xl border border-stone-200 px-2.5 py-1.5 text-right tabular-nums font-bold"
                  />
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 font-semibold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={finalizeAfterBatch}
                onChange={(e) => setFinalizeAfterBatch(e.target.checked)}
                className="rounded border-stone-300 text-amber-700 focus:ring-amber-600"
              />
              <span>Chốt hoàn tất phiếu ngay sau đợt xuất này</span>
            </label>

            {finalizeAfterBatch && (
              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Lý do thiếu hàng (nếu tổng xuất chưa đủ theo yêu cầu)
                </label>
                <input
                  value={batchShortageReason}
                  onChange={(e) => setBatchShortageReason(e.target.value)}
                  placeholder="Nhập lý do nếu kho không đủ cấp..."
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 focus:border-amber-600 focus:outline-none"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="px-3 py-2 rounded-xl text-stone-600 hover:bg-stone-100 font-semibold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={issuingBatch}
                className="px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {issuingBatch ? 'Đang trừ kho...' : 'Xác nhận xuất đợt này'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Complete Modal */}
      {showCompleteModal && selected && createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 p-4">
          <form
            onSubmit={handleCompleteSubmit}
            className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-md p-5 space-y-4 text-xs"
          >
            <h3 className="text-base font-bold text-stone-900">Chốt hoàn tất phiếu {selected.code}</h3>
            {hasShortageOnSelected && (
              <div className="rounded-xl bg-orange-50 border border-orange-200 p-3 text-orange-900 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                <span>Số lượng đã xuất hiện vẫn ít hơn yêu cầu. Phiếu sẽ chuyển sang trạng thái Đã xuất thiếu (ISSUED_SHORT).</span>
              </div>
            )}
            {hasShortageOnSelected && (
              <div>
                <label className="block font-bold text-stone-700 mb-1">Lý do xuất thiếu *</label>
                <textarea
                  required
                  rows={2}
                  value={completeShortageReason}
                  onChange={(e) => setCompleteShortageReason(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2"
                />
              </div>
            )}
            <div>
              <label className="block font-bold text-stone-700 mb-1">Ghi chú hoàn tất</label>
              <input
                value={fulfillmentNote}
                onChange={(e) => setFulfillmentNote(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowCompleteModal(false)}
                className="px-3 py-2 rounded-xl text-stone-600 hover:bg-stone-100 font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={completing}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {completing ? 'Đang chốt...' : 'Chốt hoàn tất'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Reject Modal */}
      {showRejectModal && selected && createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-md p-5 space-y-4 text-xs"
          >
            <h3 className="text-base font-bold text-stone-900">Từ chối phiếu {selected.code}</h3>
            <div>
              <label className="block font-bold text-stone-700 mb-1">Lý do từ chối *</label>
              <textarea
                required
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="px-3 py-2 rounded-xl text-stone-600 hover:bg-stone-100 font-semibold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={rejecting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {rejecting ? 'Đang xử lý...' : 'Xác nhận từ chối'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};
