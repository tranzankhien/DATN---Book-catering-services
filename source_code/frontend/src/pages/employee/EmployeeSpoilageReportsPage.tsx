import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  Plus,
  RefreshCw,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { inventoryService } from '../../services/inventoryService';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../hooks/useToast';
import type { IngredientDto, StockAdjustmentApprovalStatus, StockAdjustmentDto } from '../../services/types';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

const APPROVAL_META: Record<StockAdjustmentApprovalStatus, { label: string; className: string }> = {
  PENDING: { label: 'Chờ Admin duyệt', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  APPROVED: { label: 'Đã duyệt trừ kho', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  REJECTED: { label: 'Bị từ chối', className: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export const EmployeeSpoilageReportsPage: React.FC = () => {
  const { showToast } = useToast();

  const [reports, setReports] = useState<StockAdjustmentDto[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showModal, setShowModal] = useState<boolean>(false);

  const [ingredientId, setIngredientId] = useState<number>(0);
  const [spoilQty, setSpoilQty] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [evidenceImageUrl, setEvidenceImageUrl] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reportList, ingList] = await Promise.all([
        inventoryService.getEmployeeSpoilageReports(),
        inventoryService.getEmployeeInventoryIngredients(),
      ]);
      setReports(reportList || []);
      setIngredients(ingList || []);
      if (ingList && ingList.length > 0 && ingredientId === 0) {
        setIngredientId(ingList[0].id);
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tải danh sách phiếu báo hỏng nguyên liệu'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const selectedIngredient = ingredients.find((i) => i.id === ingredientId);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes((file.type || '').toLowerCase())) {
      showToast('Chỉ chấp nhận tệp ảnh JPG, PNG, WEBP hoặc GIF.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      showToast('Dung lượng ảnh minh chứng tối đa 5MB.', 'error');
      e.target.value = '';
      return;
    }

    try {
      setUploadingImage(true);
      const uploaded = await inventoryService.uploadEvidenceImage(file);
      setEvidenceImageUrl(uploaded.url);
      showToast('Đã tải ảnh minh chứng lên hệ thống.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tải ảnh minh chứng'), 'error');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const resetForm = () => {
    setSpoilQty('');
    setReason('');
    setEvidenceImageUrl('');
    if (ingredients.length > 0) {
      setIngredientId(ingredients[0].id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingredientId) {
      showToast('Vui lòng chọn nguyên liệu bị hỏng.', 'error');
      return;
    }

    const parsed = parseFloat(spoilQty);
    if (Number.isNaN(parsed) || parsed === 0) {
      showToast('Vui lòng nhập số lượng nguyên liệu hỏng hợp lệ (> 0 hoặc số âm).', 'error');
      return;
    }
    const negativeChange = parsed > 0 ? -Math.abs(parsed) : parsed;
    if (Math.abs(negativeChange) < 0.001) {
      showToast('Số lượng báo hỏng tối thiểu là 0.001.', 'error');
      return;
    }
    if (!reason.trim()) {
      showToast('Vui lòng nhập nguyên nhân hư hỏng / ôi thiu.', 'error');
      return;
    }
    if (!evidenceImageUrl.trim()) {
      showToast('Bắt buộc phải tải lên ảnh minh chứng trước khi gửi phiếu báo hỏng.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const created = await inventoryService.createEmployeeSpoilageReport({
        ingredientId,
        quantityChange: negativeChange,
        reason: reason.trim(),
        adjustmentCategory: 'SPOILAGE',
        evidenceImageUrl: evidenceImageUrl.trim(),
      });
      showToast(`Đã gửi phiếu báo hỏng ${created.code} (chờ Admin duyệt).`, 'success');
      setShowModal(false);
      resetForm();
      void loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể gửi phiếu báo hỏng nguyên liệu'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const pendingCount = reports.filter((r) => r.approvalStatus === 'PENDING').length;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
            <AlertTriangle className="h-4 w-4" />
            <span>Kiểm soát kho bếp & Minh chứng hao hụt</span>
          </div>
          <h1 className="text-2xl font-bold text-stone-900 mt-1">Báo hỏng nguyên liệu kèm ảnh</h1>
          <p className="text-sm text-stone-500 mt-1">
            Nhân viên ghi nhận nguyên liệu hư hỏng, ôi thiu kèm ảnh chụp thực tế. Tồn kho chỉ trừ sau khi Admin kiểm ảnh và duyệt.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-amber-700' : ''}`} />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl bg-amber-700 hover:bg-amber-800 text-white shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Lập phiếu báo hỏng</span>
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-stone-500 font-medium">Tổng phiếu báo hỏng</p>
            <p className="text-2xl font-bold text-stone-900 mt-0.5 tabular-nums">{reports.length}</p>
          </div>
          <Camera className="h-6 w-6 text-stone-400" />
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-amber-800 font-medium">Đang chờ Admin duyệt</p>
            <p className="text-2xl font-bold text-amber-800 mt-0.5 tabular-nums">{pendingCount}</p>
          </div>
          <Clock className="h-6 w-6 text-amber-600" />
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-800 font-medium">Đã duyệt trừ kho</p>
            <p className="text-2xl font-bold text-emerald-800 mt-0.5 tabular-nums">
              {reports.filter((r) => r.approvalStatus === 'APPROVED').length}
            </p>
          </div>
          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
        </div>
      </div>

      {/* Reports list */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold">
                <th className="py-3 px-4 whitespace-nowrap">Mã phiếu</th>
                <th className="py-3 px-4 min-w-[180px]">Nguyên liệu</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Số lượng hỏng</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Ảnh minh chứng</th>
                <th className="py-3 px-4 min-w-[200px]">Nguyên nhân</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Trạng thái</th>
                <th className="py-3 px-4 min-w-[180px]">Phản hồi duyệt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && reports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    Đang tải danh sách phiếu báo hỏng...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-500">
                    Chưa có phiếu báo hỏng nào được gửi.
                  </td>
                </tr>
              ) : (
                reports.map((rep) => {
                  const statusKey = (rep.approvalStatus || 'PENDING') as StockAdjustmentApprovalStatus;
                  const meta = APPROVAL_META[statusKey] || APPROVAL_META.PENDING;
                  return (
                    <tr key={rep.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 font-bold text-stone-800 tabular-nums whitespace-nowrap">
                        <div>{rep.code}</div>
                        <div className="text-[11px] font-normal text-stone-400">{formatDateTime(rep.createdAt)}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-stone-900">{rep.ingredientName}</div>
                        <div className="text-[11px] text-stone-400 tabular-nums">{rep.ingredientCode}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-rose-700 tabular-nums whitespace-nowrap">
                        {rep.quantityChange} {rep.unit}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {rep.evidenceImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewImageUrl(rep.evidenceImageUrl!)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-200 hover:border-amber-500 hover:bg-amber-50 text-stone-700 font-semibold cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-amber-700" />
                            <span>Xem ảnh</span>
                          </button>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-stone-700">{rep.reason}</td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.className}`}>
                          {statusKey === 'REJECTED' && <XCircle className="h-3 w-3" />}
                          {statusKey === 'APPROVED' && <CheckCircle2 className="h-3 w-3" />}
                          {statusKey === 'PENDING' && <Clock className="h-3 w-3" />}
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-stone-600">
                        {rep.reviewedByName ? (
                          <div>
                            <div className="font-semibold text-stone-800">{rep.reviewedByName}</div>
                            <div className="text-stone-400">{formatDateTime(rep.reviewedAt)}</div>
                            {rep.reviewNote && <div className="text-stone-700 mt-0.5 italic">{rep.reviewNote}</div>}
                          </div>
                        ) : (
                          <span className="text-stone-400 italic">Đang chờ Admin kiểm tra</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Spoilage Modal */}
      {showModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-stone-950/65 flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-4 my-8"
            >
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-700" />
                  <h2 className="text-base font-bold text-stone-900">Gửi phiếu báo hỏng nguyên liệu</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label htmlFor="emp-spoil-ing" className="block font-bold text-stone-700 mb-1">
                    Nguyên liệu bị hỏng <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="emp-spoil-ing"
                    value={ingredientId}
                    onChange={(e) => setIngredientId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white focus:outline-none focus:border-amber-600 font-medium"
                  >
                    <option value={0}>-- Chọn nguyên liệu --</option>
                    {ingredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} ({ing.code}) - Tồn: {ing.currentStock} {ing.unit}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="emp-spoil-qty" className="block font-bold text-stone-700 mb-1">
                    Số lượng hư hỏng cần hủy <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="emp-spoil-qty"
                      type="number"
                      step="0.001"
                      placeholder="VD: 2.5 (sẽ ghi nhận giảm 2.5)"
                      value={spoilQty}
                      onChange={(e) => setSpoilQty(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 focus:outline-none focus:border-amber-600 tabular-nums font-semibold"
                    />
                    {selectedIngredient && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 font-medium">
                        {selectedIngredient.unit}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="emp-spoil-reason" className="block font-bold text-stone-700 mb-1">
                    Nguyên nhân hư hỏng <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="emp-spoil-reason"
                    rows={3}
                    placeholder="VD: Phát hiện bị dập nát / ôi thiu do mất điện kho lạnh..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label htmlFor="emp-spoil-photo" className="block font-bold text-stone-700 mb-1">
                    Ảnh minh chứng thực tế (JPG/PNG/WEBP/GIF, tối đa 5MB) <span className="text-rose-500">*</span>
                  </label>
                  <label
                    htmlFor="emp-spoil-photo"
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 p-4 text-center cursor-pointer hover:border-amber-600 hover:bg-amber-50/40 transition-colors"
                  >
                    <Upload className="h-5 w-5 text-amber-700" />
                    <span className="font-semibold text-stone-700">
                      {uploadingImage ? 'Đang tải ảnh lên...' : 'Chọn ảnh minh chứng từ thiết bị'}
                    </span>
                    <input
                      id="emp-spoil-photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageFileChange}
                      disabled={uploadingImage}
                      className="sr-only"
                    />
                  </label>

                  {evidenceImageUrl && (
                    <div className="mt-2 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2">
                      <img
                        src={evidenceImageUrl}
                        alt="Ảnh minh chứng báo hỏng"
                        loading="lazy"
                        decoding="async"
                        className="h-14 w-14 rounded-lg object-cover border border-stone-200"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-emerald-800">Đã đính kèm ảnh minh chứng</p>
                        <p className="text-[11px] text-stone-500 truncate">{evidenceImageUrl}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEvidenceImageUrl('')}
                        className="text-rose-600 hover:text-rose-800 font-semibold px-2 py-1"
                      >
                        Xóa
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-2 text-xs font-semibold rounded-xl text-stone-600 hover:bg-stone-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingImage}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-700 hover:bg-amber-800 text-white disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Đang gửi...' : 'Gửi phiếu chờ duyệt'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Evidence Preview Modal */}
      {previewImageUrl &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-stone-950/80 flex items-center justify-center p-4"
            onClick={() => setPreviewImageUrl(null)}
          >
            <div className="bg-white rounded-2xl max-w-2xl w-full p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-stone-900">Ảnh minh chứng nguyên liệu hư hỏng</span>
                <button
                  type="button"
                  onClick={() => setPreviewImageUrl(null)}
                  className="p-1 rounded-lg text-stone-500 hover:bg-stone-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <img
                src={previewImageUrl}
                alt="Ảnh minh chứng báo hỏng"
                loading="lazy"
                decoding="async"
                className="w-full max-h-[70vh] object-contain rounded-xl bg-stone-100"
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
