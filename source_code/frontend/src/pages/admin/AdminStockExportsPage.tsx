import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  PackageCheck,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  X,
  Trash2,
  Send,
  Ban,
  Eye,
  Layers,
} from 'lucide-react';
import {
  stockExportService,
  type StockExportRequestDto,
  type StockExportRequestStatus,
} from '../../services/stockExportService';
import type { IngredientDto } from '../../services/types';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';
import { formatDateTimeVn, formatQuantity } from '../../hooks/useFormatters';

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
  const [requests, setRequests] = useState<StockExportRequestDto[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StockExportRequestStatus | ''>('');
  const [keyword, setKeyword] = useState('');

  // Detail modal
  const [selected, setSelected] = useState<StockExportRequestDto | null>(null);

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientRole, setRecipientRole] = useState('Bếp trưởng / Điều phối');
  const [neededAtLocal, setNeededAtLocal] = useState(() => {
    const d = new Date(Date.now() + 2 * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [purpose, setPurpose] = useState('');
  const [createItems, setCreateItems] = useState<Array<{ ingredientId: number; requestedQuantity: string; note: string }>>([
    { ingredientId: 0, requestedQuantity: '1', note: '' },
  ]);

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

  const loadData = async () => {
    try {
      setLoading(true);
      const [reqs, ings] = await Promise.all([
        stockExportService.listRequests({ status: statusFilter, keyword }),
        ingredients.length ? Promise.resolve(ingredients) : stockExportService.getActiveIngredients(),
      ]);
      setRequests(reqs || []);
      if (!ingredients.length) {
        setIngredients(ings || []);
        if (ings && ings.length > 0) {
          setCreateItems([{ ingredientId: ings[0].id, requestedQuantity: '1', note: '' }]);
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
  }, [statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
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
    if (validItems.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 nguyên liệu với số lượng > 0.', 'error');
      return;
    }
    try {
      setCreating(true);
      const isoNeeded = `${neededAtLocal}:00+07:00`;
      const created = await stockExportService.createRequest({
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

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md flex gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã phiếu (PXK...), người nhận, mục đích..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stone-200 focus:border-amber-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 cursor-pointer"
          >
            Tìm
          </button>
        </form>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StockExportRequestStatus | '')}
            className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-medium text-stone-700 bg-white focus:border-amber-600 focus:outline-none"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="PENDING">Chờ xuất kho</option>
            <option value="IN_PROGRESS">Đang xuất nhiều đợt</option>
            <option value="ISSUED_FULL">Đã xuất đủ</option>
            <option value="ISSUED_SHORT">Đã xuất thiếu</option>
            <option value="CONFIRMED_FULL">NV xác nhận đủ</option>
            <option value="CONFIRMED_SHORT">NV xác nhận thiếu</option>
            <option value="REJECTED">Đã từ chối</option>
          </select>

          <button
            type="button"
            onClick={loadData}
            className="p-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 cursor-pointer"
            title="Làm mới"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-amber-700' : ''}`} />
          </button>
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
                <th className="py-3.5 px-4 whitespace-nowrap">Thời điểm cần</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Số đợt xuất</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Trạng thái</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-stone-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-amber-700 mb-2" />
                    Đang tải danh sách phiếu xuất kho...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-stone-400">
                    Chưa có phiếu yêu cầu xuất kho nào phù hợp.
                  </td>
                </tr>
              ) : (
                requests.map((r) => {
                  const meta = STATUS_META[r.status] || {
                    label: r.status,
                    className: 'bg-stone-100 text-stone-700 border-stone-200',
                  };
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
                        {r.orderCodeSnapshot && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                            Đơn: {r.orderCodeSnapshot}
                          </span>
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
      </div>

      {/* Create Modal */}
      {showCreateModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-4">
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

              <div className="space-y-2 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-800">Danh sách nguyên liệu yêu cầu</span>
                  <button
                    type="button"
                    onClick={() =>
                      setCreateItems((prev) => [
                        ...prev,
                        { ingredientId: ingredients[0]?.id || 0, requestedQuantity: '1', note: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-amber-800 font-bold hover:underline cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Thêm dòng
                  </button>
                </div>

                {createItems.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      value={row.ingredientId}
                      onChange={(e) =>
                        setCreateItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, ingredientId: Number(e.target.value) } : it))
                        )
                      }
                      className="col-span-6 rounded-xl border border-stone-200 px-2.5 py-2 focus:border-amber-600 focus:outline-none"
                    >
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} (Tồn: {formatQuantity(ing.currentStock)} {ing.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      required
                      value={row.requestedQuantity}
                      onChange={(e) =>
                        setCreateItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, requestedQuantity: e.target.value } : it))
                        )
                      }
                      placeholder="SL"
                      className="col-span-3 rounded-xl border border-stone-200 px-2.5 py-2 tabular-nums focus:border-amber-600 focus:outline-none"
                    />
                    <input
                      value={row.note}
                      onChange={(e) =>
                        setCreateItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, note: e.target.value } : it))
                        )
                      }
                      placeholder="Ghi chú"
                      className="col-span-2 rounded-xl border border-stone-200 px-2.5 py-2 focus:border-amber-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={createItems.length === 1}
                      onClick={() => setCreateItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 p-1.5 text-stone-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-4">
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
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4">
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
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4">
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
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4">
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
