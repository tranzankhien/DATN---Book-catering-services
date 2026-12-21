import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Receipt,
  ArrowLeft,
  FileDown,
  CheckCircle2,
  Clock,
  Trash2,
  CreditCard,
  Truck,
  Boxes,
  Coins,
  RefreshCw,
  X,
  AlertCircle,
  ShieldCheck,
  Ban,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import { inventoryService } from '../../services/inventoryService';
import type {
  StockReceiptDto,
  StockReceiptPaymentPayload,
  StockReceiptCancelReasonCategory,
} from '../../services/types';
import { useToast } from '../../hooks/useToast';

export const AdminStockReceiptDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [receipt, setReceipt] = useState<StockReceiptDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const [confirming, setConfirming] = useState<boolean>(false);

  // Payment Modal
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentNote, setPaymentNote] = useState<string>('');
  const [submittingPayment, setSubmittingPayment] = useState<boolean>(false);

  // Cancel Confirmed Receipt Modal
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [cancelCategory, setCancelCategory] = useState<StockReceiptCancelReasonCategory>('DAMAGED');
  const [cancelDetail, setCancelDetail] = useState<string>('');
  const [cancelEvidenceUrl, setCancelEvidenceUrl] = useState<string>('');
  const [uploadingEvidence, setUploadingEvidence] = useState<boolean>(false);
  const [submittingCancel, setSubmittingCancel] = useState<boolean>(false);

  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingEvidence(true);
      const res = await inventoryService.uploadEvidenceImage(file);
      setCancelEvidenceUrl(res.url);
      showToast('Đã tải lên ảnh minh chứng thành công!', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Không thể tải ảnh minh chứng', 'error');
    } finally {
      setUploadingEvidence(false);
    }
  };

  const handleConfirmCancelReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receipt) return;
    if (!cancelDetail.trim()) {
      showToast('Vui lòng nhập mô tả chi tiết lý do hủy phiếu.', 'error');
      return;
    }
    if (!cancelEvidenceUrl) {
      showToast('Vui lòng tải lên hình ảnh minh chứng trước khi hủy phiếu.', 'error');
      return;
    }
    try {
      setSubmittingCancel(true);
      const updated = await inventoryService.cancelStockReceipt(receipt.id, {
        reasonCategory: cancelCategory,
        reasonDetail: cancelDetail.trim(),
        evidenceImageUrl: cancelEvidenceUrl,
      });
      setReceipt(updated);
      setShowCancelModal(false);
      setCancelDetail('');
      setCancelEvidenceUrl('');
      showToast('Đã hủy phiếu nhập kho và hoàn tồn kho nguyên liệu!', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Không thể hủy phiếu nhập kho', 'error');
    } finally {
      setSubmittingCancel(false);
    }
  };

  const loadReceipt = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await inventoryService.getStockReceiptById(Number(id));
      setReceipt(data);
    } catch {
      showToast('Không tìm thấy phiếu nhập nguyên liệu', 'error');
      navigate('/admin/inventory/receipts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReceipt();
  }, [id]);

  const handleDownloadPdf = async () => {
    if (!receipt) return;
    try {
      setDownloadingPdf(true);
      showToast(`Đang kết xuất PDF phiếu ${receipt.code}...`, 'info');
      await inventoryService.downloadReceiptPdf(receipt.id, receipt.code);
      showToast(`Tải file PDF ${receipt.code} thành công!`, 'success');
    } catch {
      showToast('Không thể xuất file PDF', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleConfirm = async () => {
    if (!receipt) return;
    if (
      !window.confirm(
        `Xác nhận nhập kho phiếu ${receipt.code}? Tồn kho sẽ được cộng tăng và giá vốn bình quân di động sẽ được tính lại ngay lập tức.`
      )
    ) {
      return;
    }
    try {
      setConfirming(true);
      const res = await inventoryService.confirmStockReceipt(receipt.id);
      showToast('Xác nhận nhập kho thành công! Đã tăng tồn kho và cập nhật giá vốn.', 'success');
      setReceipt(res);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Không thể xác nhận phiếu nhập';
      showToast(msg, 'error');
    } finally {
      setConfirming(false);
    }
  };

  const handleDeleteDraft = async () => {
    if (!receipt) return;
    if (!window.confirm(`Bạn có chắc muốn xóa vĩnh viễn phiếu nhập nháp "${receipt.code}"?`)) {
      return;
    }
    try {
      await inventoryService.deleteDraftReceipt(receipt.id);
      showToast(`Đã xóa phiếu nhập ${receipt.code}`, 'success');
      navigate('/admin/inventory/receipts');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Không thể xóa phiếu';
      showToast(msg, 'error');
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receipt) return;

    try {
      setSubmittingPayment(true);
      // Quy tắc SRS BR-11: Thanh toán toàn bộ giá trị phiếu nhập
      const payload: StockReceiptPaymentPayload = {
        paymentAmount: receipt.totalAmount,
        paymentNote: paymentNote.trim() || undefined,
      };
      const res = await inventoryService.recordPayment(receipt.id, payload);
      showToast('Ghi nhận thanh toán toàn bộ thành công!', 'success');
      setReceipt(res);
      setShowPaymentModal(false);
      setPaymentNote('');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Không thể ghi nhận thanh toán';
      showToast(msg, 'error');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
  };

  const formatDate = (isoStr: string) => {
    if (!isoStr) return '—';
    return new Date(isoStr).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatDateTime = (isoStr: string) => {
    if (!isoStr) return '—';
    return new Date(isoStr).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading || !receipt) {
    return (
      <div className="p-12 text-center text-stone-400">
        <RefreshCw className="h-8 w-8 animate-spin mx-auto text-amber-600 mb-3" />
        <p className="text-sm">Đang tải chi tiết phiếu nhập...</p>
      </div>
    );
  }

  const isConfirmed = receipt.status === 'CONFIRMED';
  const isCancelled = receipt.status === 'CANCELLED';

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/inventory/receipts"
            className="p-2 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="tabular-nums text-xs font-bold text-stone-500 uppercase">Phiếu Nhập</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isConfirmed
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : isCancelled
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {isConfirmed ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    Đã nhập kho
                  </>
                ) : isCancelled ? (
                  <>
                    <Ban className="h-3 w-3" />
                    Đã hủy phiếu
                  </>
                ) : (
                  <>
                    <Clock className="h-3 w-3" />
                    Bản nháp
                  </>
                )}
              </span>
            </div>
            <h1 className="text-2xl font-black text-stone-900 tracking-tight tabular-nums mt-0.5">
              {receipt.code}
            </h1>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Download PDF button */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            title="Xuất file PDF khổ A4 chuẩn in ấn"
          >
            <FileDown className={`h-4 w-4 text-amber-700 ${downloadingPdf ? 'animate-bounce' : ''}`} />
            <span>{downloadingPdf ? 'Đang tạo PDF...' : 'Xuất phiếu nhập PDF'}</span>
          </button>

          {receipt.status === 'DRAFT' && (
            <>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={confirming}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-amber-700 text-white hover:bg-amber-800 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                title="Cộng kho và tính giá vốn"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{confirming ? 'Đang xác nhận...' : 'Xác nhận nhập kho'}</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteDraft}
                className="p-2 text-stone-400 hover:text-rose-600 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer"
                title="Xóa phiếu nháp"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}

          {isConfirmed && receipt.remainingAmount > 0 && (
            <button
              type="button"
              onClick={() => {
                setPaymentAmount(receipt.remainingAmount.toString());
                setShowPaymentModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-700 text-white hover:bg-amber-800 transition-colors shadow-xs cursor-pointer"
            >
              <CreditCard className="h-4 w-4" />
              <span>Ghi nhận thanh toán</span>
            </button>
          )}

          {isConfirmed && (
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors shadow-xs cursor-pointer"
            >
              <Ban className="h-4 w-4" />
              <span>Hủy phiếu đã nhập</span>
            </button>
          )}

          {isCancelled && (
            <Link
              to={`/admin/inventory/receipts/new?cloneFrom=${receipt.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-700 text-white hover:bg-amber-800 transition-colors shadow-xs"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Tạo phiếu mới từ phiếu đã hủy</span>
            </Link>
          )}
        </div>
      </div>

      {isCancelled && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-rose-900 text-sm">
              <Ban className="h-4 w-4 text-rose-600" />
              <span>Phiếu nhập kho đã bị hủy ({receipt.cancelReasonCategory || 'OTHER'})</span>
            </div>
            <p className="text-rose-800 leading-relaxed">
              <strong>Lý do chi tiết:</strong> {receipt.cancelReasonDetail || 'Không có mô tả'}
            </p>
            <p className="text-rose-700/80 text-[11px]">
              Người hủy: <strong>{receipt.cancelledByEmail || 'Admin'}</strong> • Thời gian:{' '}
              {receipt.cancelledAt ? formatDateTime(receipt.cancelledAt) : '—'}
            </p>
          </div>
          {receipt.cancelEvidenceImageUrl && (
            <a
              href={receipt.cancelEvidenceImageUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 group flex items-center gap-3 rounded-xl border border-rose-200 bg-white p-2 hover:border-rose-400 transition-colors"
            >
              <img
                src={receipt.cancelEvidenceImageUrl}
                alt="Ảnh minh chứng hủy phiếu"
                loading="lazy"
                decoding="async"
                className="h-16 w-20 object-cover rounded-lg border border-stone-200"
              />
              <div className="text-left pr-2">
                <span className="text-[11px] font-bold text-rose-800 block group-hover:underline">
                  Ảnh minh chứng
                </span>
                <span className="text-[10px] text-stone-500">Bấm để xem ảnh gốc</span>
              </div>
            </a>
          )}
        </div>
      )}

      {/* Overview Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Card 1: NCC */}
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-stone-400 font-bold uppercase text-[10px] tracking-wider">
            <Truck className="h-3.5 w-3.5 text-amber-600" />
            <span>Nhà Cung Cấp</span>
          </div>
          <div>
            <div className="font-bold text-stone-900 text-sm">{receipt.supplierName}</div>
            <div className="text-stone-500 tabular-nums mt-0.5">SĐT: {receipt.supplierPhone}</div>
            {receipt.supplierAddress && (
              <div className="text-stone-400 text-[11px] truncate mt-0.5">{receipt.supplierAddress}</div>
            )}
          </div>
        </div>

        {/* Card 2: Date & Creator */}
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-stone-400 font-bold uppercase text-[10px] tracking-wider">
            <Clock className="h-3.5 w-3.5 text-blue-600" />
            <span>Thời Gian & Người Lập</span>
          </div>
          <div>
            <div className="text-stone-900 font-semibold">
              Ngày nhập: <span className="tabular-nums font-bold">{formatDate(receipt.receiptDate)}</span>
            </div>
            <div className="text-stone-500 mt-0.5">
              Người lập: <span className="font-medium text-stone-700">{receipt.createdByName || 'ADMIN'}</span>
            </div>
            {receipt.confirmedByName && (
              <div className="text-stone-500 text-[11px] mt-0.5">
                Xác nhận bởi:{' '}
                <span className="font-medium text-emerald-700">{receipt.confirmedByName}</span> (
                {formatDateTime(receipt.confirmedAt || '')})
              </div>
            )}
          </div>
        </div>

        {/* Card 3: Financial Summary */}
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-stone-400 font-bold uppercase text-[10px] tracking-wider">
            <Coins className="h-3.5 w-3.5 text-emerald-600" />
            <span>Thanh Toán & Công Nợ</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-stone-500">Tổng tiền:</span>
              <span className="tabular-nums font-bold text-stone-900 text-sm">{formatVnd(receipt.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Đã trả:</span>
              <span className="tabular-nums font-semibold text-emerald-700">{formatVnd(receipt.amountPaid)}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-stone-100">
              <span className="font-bold text-stone-700">Còn nợ:</span>
              <span className="tabular-nums font-extrabold text-rose-700">{formatVnd(receipt.remainingAmount)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-sm overflow-hidden space-y-0">
        <div className="p-4 border-b border-stone-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Boxes className="h-4 w-4 text-amber-600" />
            <span>Chi Tiết Nguyên Liệu Trong Phiếu ({receipt.items?.length || 0} dòng)</span>
          </h2>
          {receipt.note && (
            <span className="text-xs text-stone-500 italic max-w-md truncate">Ghi chú: {receipt.note}</span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-stone-50/90 border-b border-stone-200 text-stone-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 w-14 text-center whitespace-nowrap">STT</th>
                <th className="py-3.5 px-4 w-32 whitespace-nowrap">Mã</th>
                <th className="py-3.5 px-4 min-w-[260px]">Tên Nguyên Liệu</th>
                <th className="py-3.5 px-4 w-24 text-center whitespace-nowrap">Đơn Vị</th>
                <th className="py-3.5 px-4 text-right w-36 whitespace-nowrap">Số Lượng</th>
                <th className="py-3.5 px-4 text-right w-40 whitespace-nowrap">Đơn Giá</th>
                <th className="py-3.5 px-4 text-right w-44 whitespace-nowrap">Thành Tiền</th>
                <th className="py-3.5 px-4 min-w-[180px]">Ghi Chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {receipt.items?.map((item) => (
                <tr key={item.id} className="hover:bg-amber-50/20 group">
                  <td className="py-3.5 px-4 text-center tabular-nums text-stone-400 whitespace-nowrap">{item.lineNo}</td>
                  <td className="py-3.5 px-4 tabular-nums font-bold text-stone-800 whitespace-nowrap bg-stone-50/40">
                    {item.ingredientCode}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-stone-900 group-hover:text-amber-800 transition-colors">
                    {item.ingredientName}
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-stone-100 font-medium text-stone-700 border border-stone-200/80">
                      {item.unit}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums font-bold text-stone-900 whitespace-nowrap">
                    {item.quantity} <span className="text-[11px] text-stone-400 font-normal">{item.unit}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-stone-700 whitespace-nowrap">
                    {formatVnd(item.unitPrice)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums font-black text-amber-900 whitespace-nowrap text-sm">
                    {formatVnd(item.lineTotal)}
                  </td>
                  <td className="py-3.5 px-4 text-stone-500 italic text-[11px]">
                    {item.note || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-stone-50/90 border-t border-stone-200 font-bold text-xs">
                <td colSpan={6} className="py-3.5 px-4 text-right text-stone-600">
                  TỔNG CỘNG TIỀN PHIẾU:
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums font-black text-amber-800 text-sm">
                  {formatVnd(receipt.totalAmount)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {showPaymentModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-stone-950/65 flex items-center justify-center p-4">
            <form
              onSubmit={handlePaymentSubmit}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4 animate-in fade-in duration-150"
            >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-purple-600" />
                <h3 className="text-base font-bold text-stone-900">Ghi Nhận Thanh Toán NCC</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-stone-50 p-3 rounded-xl border border-stone-100 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-stone-500">Mã phiếu:</span>
                <span className="tabular-nums font-bold text-stone-900">{receipt.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Tổng tiền phiếu:</span>
                <span className="tabular-nums font-bold text-stone-900">{formatVnd(receipt.totalAmount)}</span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-stone-200">
                <span className="font-bold text-stone-700">Số tiền thanh toán:</span>
                <span className="tabular-nums font-extrabold text-base text-emerald-700">
                  {formatVnd(receipt.totalAmount)}
                </span>
              </div>
              <p className="text-[11px] text-stone-400 italic pt-0.5">
                * Hệ thống ghi nhận thanh toán toàn bộ cho phiếu nhập đã xác nhận kho.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">Ghi chú thanh toán (tùy chọn)</label>
                <input
                  type="text"
                  placeholder="VD: Ủy nhiệm chi số UNC-8899, chuyển khoản qua Vietcombank..."
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 focus:outline-none focus:border-amber-600 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="px-3 py-2 text-xs font-semibold rounded-xl text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={submittingPayment}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submittingPayment ? 'Đang lưu...' : 'Xác Nhận Thanh Toán Toàn Bộ'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Cancel Confirmed Receipt Modal */}
      {showCancelModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/60 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleConfirmCancelReceipt}
            className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-lg p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Ban className="h-5 w-5 text-rose-600" />
                <h3 className="text-base font-bold text-stone-900">Hủy phiếu nhập đã xác nhận</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 leading-relaxed">
              Thao tác này sẽ trừ lại toàn bộ số lượng nguyên liệu đã cộng từ phiếu <strong>{receipt.code}</strong> khỏi tồn kho hiện tại. Bắt buộc đính kèm ảnh minh chứng (hàng hỏng, lỗi, giao nhầm...).
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700">Phân loại lý do</label>
              <select
                value={cancelCategory}
                onChange={(e) => setCancelCategory(e.target.value as StockReceiptCancelReasonCategory)}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs font-medium text-stone-800 focus:border-amber-600 focus:outline-none"
              >
                <option value="DAMAGED">Hàng hóa hư hỏng / ôi thiu (DAMAGED)</option>
                <option value="DEFECTIVE">Hàng lỗi / kém chất lượng (DEFECTIVE)</option>
                <option value="WRONG_ITEM">Giao nhầm mặt hàng / sai quy cách (WRONG_ITEM)</option>
                <option value="OTHER">Lý do khác (OTHER)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700">
                Mô tả chi tiết <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={cancelDetail}
                onChange={(e) => setCancelDetail(e.target.value)}
                placeholder="Nhập rõ tình trạng thực tế của lô hàng cần hủy..."
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-800 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700">
                Ảnh minh chứng bắt buộc <span className="text-rose-500">*</span>
              </label>
              <label className="flex items-center justify-center gap-2 w-full rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 hover:bg-amber-50/40 hover:border-amber-400 py-4 px-3 text-xs font-semibold text-stone-700 cursor-pointer transition-colors">
                {uploadingEvidence ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin text-amber-700" />
                    <span>Đang tải ảnh lên...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 text-amber-700" />
                    <span>Chọn ảnh minh chứng (JPG, PNG, WEBP ≤ 5MB)</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleEvidenceUpload}
                  className="hidden"
                />
              </label>

              {cancelEvidenceUrl && (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5">
                  <img
                    src={cancelEvidenceUrl}
                    alt="Preview minh chứng"
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-16 object-cover rounded-lg border border-stone-200"
                  />
                  <div className="text-xs flex-1 min-w-0">
                    <p className="font-bold text-emerald-800 flex items-center gap-1">
                      <ImageIcon className="h-3.5 w-3.5" /> Đã tải lên minh chứng
                    </p>
                    <p className="text-[11px] text-stone-500 truncate">{cancelEvidenceUrl}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="px-3 py-2 text-xs font-semibold rounded-xl text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={submittingCancel || uploadingEvidence || !cancelEvidenceUrl}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submittingCancel ? 'Đang hủy phiếu...' : 'Xác Nhận Hủy Phiếu Nhập'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};

