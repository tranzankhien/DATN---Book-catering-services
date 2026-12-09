import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  PackageCheck,
  Plus,
  RefreshCw,
  CheckCircle2,
  X,
  Trash2,
  Eye,
  Layers,
} from 'lucide-react';
import {
  stockExportService,
  type StockExportRequestDto,
  type StockExportRequestStatus,
} from '../../services/stockExportService';
import type { IngredientDto } from '../../services/types';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';
import { formatDateTimeVn, formatQuantity } from '../../hooks/useFormatters';

const STATUS_META: Record<StockExportRequestStatus, { label: string; className: string }> = {
  PENDING: { label: 'Chờ thủ kho xuất', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  IN_PROGRESS: { label: 'Đang xuất theo đợt', className: 'bg-sky-50 text-sky-800 border-sky-200' },
  ISSUED_FULL: { label: 'Đã xuất đủ (Chờ xác nhận)', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  ISSUED_SHORT: { label: 'Đã xuất thiếu (Chờ xác nhận)', className: 'bg-orange-50 text-orange-800 border-orange-200' },
  CONFIRMED_FULL: { label: 'Đã xác nhận nhận đủ', className: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  CONFIRMED_SHORT: { label: 'Đã xác nhận nhận thiếu', className: 'bg-rose-50 text-rose-800 border-rose-200' },
  REJECTED: { label: 'Bị từ chối', className: 'bg-stone-100 text-stone-600 border-stone-200' },
  CANCELLED: { label: 'Đã hủy (Theo đơn)', className: 'bg-stone-100 text-stone-500 border-stone-200' },
};

export const EmployeeStockExportsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialOrderId = searchParams.get('orderId');
  const initialOrderCode = searchParams.get('orderCode');

  const [requests, setRequests] = useState<StockExportRequestDto[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<StockExportRequestDto | null>(null);

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(Boolean(initialOrderId));
  const [creating, setCreating] = useState(false);
  const [recipientName, setRecipientName] = useState(user?.fullName || '');
  const [recipientRole, setRecipientRole] = useState('Nhân viên điều phối / Bếp');
  const [neededAtLocal, setNeededAtLocal] = useState(() => {
    const d = new Date(Date.now() + 2 * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [purpose, setPurpose] = useState(
    initialOrderCode ? `Xuất nguyên liệu phục vụ đơn tiệc ${initialOrderCode}` : ''
  );
  const [createItems, setCreateItems] = useState<Array<{ ingredientId: number; requestedQuantity: string; note: string }>>([
    { ingredientId: 0, requestedQuantity: '1', note: '' },
  ]);

  // Confirm Receipt Modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmedStatus, setConfirmedStatus] = useState<'CONFIRMED_FULL' | 'CONFIRMED_SHORT'>('CONFIRMED_FULL');
  const [confirmNote, setConfirmNote] = useState('');

  useEffect(() => {
    if (user?.fullName && !recipientName) {
      setRecipientName(user.fullName);
    }
  }, [user?.fullName]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reqs, ings] = await Promise.all([
        stockExportService.listRequests(),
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
  }, []);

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
      showToast('Vui lòng chọn ít nhất 1 nguyên liệu hợp lệ.', 'error');
      return;
    }
    try {
      setCreating(true);
      const created = await stockExportService.createRequest({
        orderId: initialOrderId ? Number(initialOrderId) : undefined,
        recipientUserId: user?.id,
        recipientName: recipientName.trim(),
        recipientRole: recipientRole.trim() || undefined,
        purpose: purpose.trim(),
        neededAt: `${neededAtLocal}:00+07:00`,
        items: validItems,
      });
      showToast(`Đã gửi yêu cầu xuất kho ${created.code}`, 'success');
      setShowCreateModal(false);
      loadData();
      setSelected(created);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tạo yêu cầu xuất kho'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const openConfirmModal = (req: StockExportRequestDto) => {
    setConfirmedStatus(req.status === 'ISSUED_SHORT' ? 'CONFIRMED_SHORT' : 'CONFIRMED_FULL');
    setConfirmNote('');
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      setConfirming(true);
      const updated = await stockExportService.confirmReceipt(selected.id, {
        confirmedStatus,
        confirmNote: confirmNote.trim() || undefined,
      });
      setSelected(updated);
      setShowConfirmModal(false);
      showToast(`Đã xác nhận nhận hàng cho phiếu ${updated.code}`, 'success');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể xác nhận nhận hàng'), 'error');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-fade-up-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 flex items-center gap-2.5">
            <PackageCheck className="h-6 w-6 text-amber-700" />
            Yêu cầu xuất kho & Xác nhận nhận hàng
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Tạo phiếu yêu cầu xuất nguyên liệu cho ca tiệc, theo dõi từng đợt thủ kho giao và xác nhận thực nhận.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="p-2.5 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 cursor-pointer"
            title="Làm mới"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-amber-700' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo yêu cầu xuất kho</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-3.5 px-4 whitespace-nowrap">Mã phiếu</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Người nhận</th>
                <th className="py-3.5 px-4">Mục đích</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Thời điểm cần</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Đợt xuất</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Trạng thái</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-stone-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-amber-700 mb-2" />
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-stone-400">
                    Chưa có phiếu yêu cầu xuất kho nào.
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
                      onClick={() => setSelected(r)}
                      className="hover:bg-amber-50/30 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-stone-900 whitespace-nowrap">{r.code}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-stone-800">{r.recipientName}</td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="line-clamp-1 text-stone-700">{r.purpose}</div>
                        {r.orderCodeSnapshot && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                            {r.orderCodeSnapshot}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-stone-600 tabular-nums whitespace-nowrap">
                        {formatDateTimeVn(r.neededAt)}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stone-100 font-bold text-stone-800">
                          <Layers className="h-3 w-3 text-amber-700" />
                          {r.exportBatchCount}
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
                          onClick={() => setSelected(r)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-amber-50 text-xs font-semibold text-stone-800 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-amber-700" />
                          <span>Xem</span>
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
              <h3 className="text-base font-bold text-stone-900">Tạo phiếu yêu cầu xuất kho</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 cursor-pointer"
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
                    className="w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Bộ phận</label>
                  <input
                    value={recipientRole}
                    onChange={(e) => setRecipientRole(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2"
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
                    className="w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Mục đích xuất kho *</label>
                  <input
                    required
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="VD: Chuẩn bị món khai vị ca tối"
                    className="w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-800">Nguyên liệu cần xuất</span>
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
                      className="col-span-6 rounded-xl border border-stone-200 px-2.5 py-2"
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
                      className="col-span-3 rounded-xl border border-stone-200 px-2.5 py-2 tabular-nums"
                    />
                    <input
                      value={row.note}
                      onChange={(e) =>
                        setCreateItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, note: e.target.value } : it))
                        )
                      }
                      placeholder="Ghi chú"
                      className="col-span-2 rounded-xl border border-stone-200 px-2.5 py-2"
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
                {creating ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Detail Modal */}
      {selected && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold text-base text-stone-900">{selected.code}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_META[selected.status]?.className || ''}`}>
                    {STATUS_META[selected.status]?.label || selected.status}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Người nhận: <strong className="text-stone-800">{selected.recipientName}</strong> • Cần lúc: {formatDateTimeVn(selected.neededAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 space-y-1">
                <div><strong>Mục đích:</strong> {selected.purpose}</div>
                {selected.shortageReason && (
                  <div className="text-orange-800"><strong>Lý do xuất thiếu:</strong> {selected.shortageReason}</div>
                )}
              </div>

              <div className="border border-stone-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Nguyên liệu</th>
                      <th className="py-2.5 px-3 text-right">Yêu cầu</th>
                      <th className="py-2.5 px-3 text-right">Đã nhận</th>
                      <th className="py-2.5 px-3 text-right">Còn thiếu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {selected.items.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2.5 px-3 font-semibold text-stone-900">{it.ingredientName}</td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums">{formatQuantity(it.requestedQuantity)} {it.unit}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums">{formatQuantity(it.issuedQuantity)} {it.unit}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-800 tabular-nums">{formatQuantity(it.remainingQuantity)} {it.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selected.batches.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-stone-900">Các đợt đã xuất ({selected.batches.length} đợt)</h4>
                  {selected.batches.map((b) => (
                    <div key={b.id} className="rounded-xl border border-stone-200 p-3 bg-stone-50/50 space-y-1">
                      <div className="font-bold text-stone-900">
                        Đợt {b.batchNo} • Bàn giao: {b.handedOverTo} ({formatDateTimeVn(b.issuedAt)})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {b.items.map((bi) => (
                          <span key={bi.id} className="px-2 py-0.5 rounded bg-white border border-stone-200 text-[11px] font-semibold">
                            {bi.ingredientName}: {formatQuantity(bi.quantity)} {bi.unit}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {(selected.status === 'ISSUED_FULL' || selected.status === 'ISSUED_SHORT') && (
              <div className="px-5 py-3.5 border-t border-stone-200 bg-stone-50 flex justify-end">
                <button
                  type="button"
                  onClick={() => openConfirmModal(selected)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Xác nhận đã nhận hàng</span>
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Employee Confirm Modal */}
      {showConfirmModal && selected && createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleConfirmSubmit}
            className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-md p-5 space-y-4 text-xs"
          >
            <h3 className="text-base font-bold text-stone-900">Xác nhận nhận hàng — {selected.code}</h3>
            <div>
              <label className="block font-bold text-stone-700 mb-1">Tình trạng thực nhận</label>
              <select
                value={confirmedStatus}
                onChange={(e) => setConfirmedStatus(e.target.value as 'CONFIRMED_FULL' | 'CONFIRMED_SHORT')}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 font-medium"
              >
                <option value="CONFIRMED_FULL">Đã nhận đủ hàng (CONFIRMED_FULL)</option>
                <option value="CONFIRMED_SHORT">Nhận thiếu hàng so với yêu cầu (CONFIRMED_SHORT)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-700 mb-1">Ghi chú xác nhận</label>
              <textarea
                rows={2}
                value={confirmNote}
                onChange={(e) => setConfirmNote(e.target.value)}
                placeholder="Ghi chú tình trạng hàng hóa khi nhận..."
                className="w-full rounded-xl border border-stone-200 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-3 py-2 rounded-xl text-stone-600 hover:bg-stone-100 font-semibold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={confirming}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {confirming ? 'Đang lưu...' : 'Xác nhận nhận hàng'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};
