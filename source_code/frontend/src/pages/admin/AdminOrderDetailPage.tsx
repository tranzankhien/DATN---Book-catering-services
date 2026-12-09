import { OrderProgress } from '../../components/OrderProgress';
import { OrderPaymentPanel } from '../../components/OrderPaymentPanel';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Copy,
  Clock4,
  History,
  ShieldCheck,
  CreditCard,
  Ban,
  Package,
  RefreshCw,
  X,
  ClipboardList,
  Tag,
} from 'lucide-react';
import { orderService } from '../../services/orderService';
import type { PaymentState } from '../../services/paymentService';
import type {
  CancellationRequestDto,
  OrderDto,
  RefundMethod,
  StockResolution,
} from '../../services/types';
import { formatVnd, formatDateTimeVn, formatQuantity } from '../../hooks/useFormatters';
import { LoadingState, ErrorState } from '../../components/StatusStates';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';
import { notifyOrderUpdated, subscribeOrderUpdated } from '../../lib/orderEvents';

export const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Admin Cancel Modal & Paid-Order Refund Review
  const [cancelModalOpen, setCancelModalOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [paymentSnapshot, setPaymentSnapshot] = useState<PaymentState>();
  const [now, setNow] = useState(Date.now);
  const [cancellationRequests, setCancellationRequests] = useState<CancellationRequestDto[]>([]);
  const [stockResolution, setStockResolution] = useState<StockResolution>('RESTOCK_INGREDIENTS');
  const [refundAmount, setRefundAmount] = useState<string>('0');
  const [refundNow, setRefundNow] = useState<boolean>(true);
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('BANK_TRANSFER');
  const [refundReference, setRefundReference] = useState<string>('');
  const [decisionNote, setDecisionNote] = useState<string>('');
  const [processingCancelAction, setProcessingCancelAction] = useState<boolean>(false);

  const currentPayment = paymentSnapshot?.orderId === order?.id ? paymentSnapshot : undefined;
  const eligibleToCancel = order?.orderStatus === 'PENDING_PAYMENT' && order.paymentStatus === 'UNPAID'
    && Boolean(order.paymentExpiresAt && Date.parse(order.paymentExpiresAt) > now);
  const hasOpenAttempt = currentPayment?.transactions.some(attempt =>
    attempt.status === 'PENDING' && Date.parse(attempt.expiresAt) > now
  );
  const cancelHint = hasOpenAttempt
    ? 'Phiên SePay đang mở. Hệ thống sẽ tự động đối soát SePay trước khi hủy.'
    : '';
  const canCancel = eligibleToCancel;

  const fetchOrderDetail = async (showLoading = true) => {
    if (!id) return;
    setPaymentSnapshot(undefined);
    try {
      if (showLoading) setLoading(true);
      setError(null);
      const data = await orderService.getAdminOrderById(Number(id));
      setOrder(data);
      setRefundAmount(String(data.totalAmount ?? 0));
      const reqs = await orderService.getOrderCancellationRequests(data.id).catch(() => []);
      setCancellationRequests(reqs);
    } catch (err) {
      if (showLoading) setError(extractErrorMessage(err));
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetail();
    const unsubscribe = subscribeOrderUpdated((event) => {
      if (!event.orderId || event.orderId === Number(id)) {
        void fetchOrderDetail(false);
      }
    });
    const handleFocus = () => {
      void fetchOrderDetail(false);
    };
    window.addEventListener('focus', handleFocus);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void fetchOrderDetail(false);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [id]);

  useEffect(() => {
    if (order?.orderStatus !== 'PENDING_PAYMENT') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [order?.orderStatus]);

  useEffect(() => {
    if (!canCancel) setCancelModalOpen(false);
  }, [canCancel]);

  const handleAdminCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !canCancel || cancelling) return;
    if (!cancelReason.trim()) {
      showToast('Vui lòng nhập lý do hủy đơn tiệc', 'error');
      return;
    }
    try {
      setCancelling(true);
      const updated = await orderService.adminCancelOrder(order.id, cancelReason.trim());
      setOrder(updated);
      setCancelModalOpen(false);
      showToast('Quản trị viên đã hủy đơn tiệc thành công.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const copyOrderCode = () => {
    if (order?.orderCode) {
      navigator.clipboard.writeText(order.orderCode);
      showToast(`Đã sao chép mã đơn: ${order.orderCode}`, 'info');
    }
  };

  if (loading) {
    return <LoadingState label="Đang nạp chi tiết đơn tiệc..." />;
  }

  if (error || !order) {
    return (
      <div className="space-y-4">
        <ErrorState message={error || 'Không tìm thấy đơn hàng.'} onRetry={fetchOrderDetail} />
        <Link to="/admin/orders" className="text-amber-800 hover:underline text-xs font-semibold">
          ← Quay lại danh sách đơn đặt tiệc
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1720px] mx-auto space-y-8 animate-fade-up-1">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
            <Link to="/admin/orders" className="hover:underline flex items-center gap-1">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Danh sách đơn đặt tiệc</span>
            </Link>
            <span>/</span>
            <span className="font-semibold text-stone-900 tabular-nums">{order.orderCode}</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-stone-900 tracking-tight mt-1 flex items-center gap-3">
            <span>Hợp đồng tiệc {order.orderCode}</span>
            <button
              type="button"
              onClick={copyOrderCode}
              className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
              title="Sao chép mã đơn"
            >
              <Copy className="h-4 w-4" />
            </button>
          </h1>
          <p className="text-xs text-stone-500 mt-1 tabular-nums">
            Thời gian tạo: {formatDateTimeVn(order.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchOrderDetail(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-colors shadow-xs cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Làm mới</span>
          </button>

          {eligibleToCancel && (
            <button
              type="button"
              disabled={!canCancel}
              aria-describedby={cancelHint ? 'admin-cancel-hint' : undefined}
              onClick={() => setCancelModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-rose-300 bg-white text-rose-700 hover:bg-rose-50 transition-colors shadow-xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Ban className="h-3.5 w-3.5" />
              <span>Admin hủy đơn</span>
            </button>
          )}
        </div>
      </div>

      {eligibleToCancel && cancelHint && <p id="admin-cancel-hint" className="text-sm text-stone-600">{cancelHint}</p>}

      {/* Progress & Payment Panels */}
      <OrderProgress order={order} role="admin" onUpdate={setOrder} />

      {/* Admin Cancellation & Refund Review Panel (ISS-18 / ISS-19) */}
      {(cancellationRequests.length > 0 ||
        ((order.orderStatus === 'PAID' || order.orderStatus === 'PREPARING') && order.paymentStatus === 'PAID')) && (
        <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-stone-900">Xử lý yêu cầu hủy &amp; hoàn tiền</h3>
          {cancellationRequests.map((req) => (
            <div key={req.id} className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-stone-900">
                  Yêu cầu #{req.id} ({req.source}) — {req.status}
                </span>
                <span className="text-stone-600 tabular-nums">
                  Hoàn dự kiến: <strong>{formatVnd(req.refundAmount)}</strong>
                  {req.hasStockExportRequests && ' • Đã có phiếu xuất kho'}
                </span>
              </div>
              <p className="text-stone-700">Lý do: {req.reason}</p>

              {req.status === 'PENDING_REVIEW' && (
                <div className="space-y-3 pt-2 border-t border-stone-200">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Xử lý kho</label>
                      <select
                        value={stockResolution}
                        onChange={(e) => setStockResolution(e.target.value as StockResolution)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      >
                        <option value="RESTOCK_INGREDIENTS">Hoàn nguyên liệu về kho</option>
                        <option value="ABSORB_COST">Giữ chi phí tiêu hao</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Số tiền hoàn (VNĐ)</label>
                      <input
                        type="number"
                        min={0}
                        max={order.totalAmount}
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Hình thức hoàn</label>
                      <select
                        value={refundMethod}
                        onChange={(e) => setRefundMethod(e.target.value as RefundMethod)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      >
                        <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                        <option value="CASH">Tiền mặt</option>
                        <option value="SEPAY_MANUAL">Đối soát SePay thủ công</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Mã tham chiếu giao dịch hoàn (bắt buộc nếu chuyển khoản ngay)"
                      value={refundReference}
                      onChange={(e) => setRefundReference(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      placeholder="Ghi chú duyệt / Lý do từ chối"
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-stone-700">
                    <input
                      type="checkbox"
                      checked={refundNow}
                      onChange={(e) => setRefundNow(e.target.checked)}
                    />
                    <span>Hoàn tiền ngay khi duyệt</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={processingCancelAction}
                      onClick={async () => {
                        try {
                          setProcessingCancelAction(true);
                          await orderService.approveCancellationRequest(req.id, {
                            decisionNote,
                            stockResolution,
                            refundAmount: Number(refundAmount || 0),
                            refundNow,
                            refundMethod,
                            refundReference,
                          });
                          showToast('Đã duyệt hủy đơn thành công.', 'success');
                          notifyOrderUpdated(order.id, 'ORDER_CANCELLED');
                          await fetchOrderDetail(false);
                        } catch (err) {
                          showToast(extractErrorMessage(err), 'error');
                        } finally {
                          setProcessingCancelAction(false);
                        }
                      }}
                      className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Duyệt hủy &amp; Hoàn tiền
                    </button>
                    <button
                      type="button"
                      disabled={processingCancelAction}
                      onClick={async () => {
                        if (!decisionNote.trim()) {
                          showToast('Vui lòng nhập lý do từ chối vào ô ghi chú.', 'error');
                          return;
                        }
                        try {
                          setProcessingCancelAction(true);
                          await orderService.rejectCancellationRequest(req.id, decisionNote.trim());
                          showToast('Đã từ chối yêu cầu hủy đơn.', 'info');
                          notifyOrderUpdated(order.id, 'ORDER_UPDATED');
                          await fetchOrderDetail(false);
                        } catch (err) {
                          showToast(extractErrorMessage(err), 'error');
                        } finally {
                          setProcessingCancelAction(false);
                        }
                      }}
                      className="rounded-lg border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 px-3 py-1.5 font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Từ chối yêu cầu
                    </button>
                  </div>
                </div>
              )}

              {req.status === 'APPROVED_REFUND_PENDING' && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200">
                  <input
                    type="text"
                    placeholder="Mã chứng từ / tham chiếu hoàn tiền"
                    value={refundReference}
                    onChange={(e) => setRefundReference(e.target.value)}
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 flex-1 min-w-[200px]"
                  />
                  <button
                    type="button"
                    disabled={processingCancelAction}
                    onClick={async () => {
                      try {
                        setProcessingCancelAction(true);
                        await orderService.markCancellationRefunded(req.id, {
                          refundMethod,
                          refundReference,
                          decisionNote,
                        });
                        showToast('Đã xác nhận hoàn tiền thành công.', 'success');
                        notifyOrderUpdated(order.id, 'ORDER_UPDATED');
                        await fetchOrderDetail(false);
                      } catch (err) {
                        showToast(extractErrorMessage(err), 'error');
                      } finally {
                        setProcessingCancelAction(false);
                      }
                    }}
                    className="rounded-lg bg-amber-700 hover:bg-amber-800 text-white px-3 py-1.5 font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Xác nhận đã hoàn tiền
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <OrderPaymentPanel
        key={order.id}
        order={order}
        onStatus={(status) => {
          setPaymentSnapshot(status);
          setNow(Date.now());
          setOrder((current) =>
            current?.id === status.orderId
              ? {
                  ...current,
                  orderStatus: status.orderStatus,
                  paymentStatus: status.paymentStatus,
                  reservation: status.reservation,
                  statusHistories: status.statusHistories,
                }
              : current
          );
        }}
      />

      {/* Main Fact Card */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 pb-4">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              order.orderStatus === 'PENDING_PAYMENT'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : order.orderStatus === 'PAID'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : order.orderStatus === 'PREPARING'
                ? 'bg-blue-50 text-blue-800 border-blue-200'
                : order.orderStatus === 'COMPLETED'
                ? 'bg-stone-100 text-stone-700 border-stone-200'
                : order.orderStatus === 'EXPIRED'
                ? 'bg-stone-100 text-stone-500 border-stone-300'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            Trạng thái đơn:{' '}
            {order.orderStatus === 'PENDING_PAYMENT'
              ? 'Chờ thanh toán (Giữ kho 15p)'
              : order.orderStatus === 'PAID'
              ? 'Đã thanh toán'
              : order.orderStatus === 'PREPARING'
              ? 'Đang chuẩn bị tiệc'
              : order.orderStatus === 'COMPLETED'
              ? 'Hoàn thành'
              : order.orderStatus === 'EXPIRED'
              ? 'Hết hạn giữ chỗ'
              : 'Đã hủy'}
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-stone-100 text-stone-700 border border-stone-200">
            Thanh toán: {order.paymentStatus}
          </span>
        </div>

        {/* Fact Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="rounded-xl bg-stone-50 p-4 border border-stone-100">
            <span className="block text-[11px] text-stone-400 font-medium">Khách hàng:</span>
            <span className="font-bold text-stone-900 text-sm mt-0.5 block">{order.customerName}</span>
            <span className="text-stone-500 tabular-nums">{order.customerPhone}</span>
          </div>

          <div className="rounded-xl bg-stone-50 p-4 border border-stone-100">
            <span className="block text-[11px] text-stone-400 font-medium">Thời gian diễn ra:</span>
            <span className="font-bold text-stone-900 text-sm mt-0.5 block tabular-nums">
              {formatDateTimeVn(order.eventDateTime)}
            </span>
            <span className="text-stone-500 tabular-nums">
              {order.tableCount} bàn (Bàn {order.guestsPerTable === 10 ? 10 : 6} khách) • {order.guestCount || order.tableCount * (order.guestsPerTable || 6)} khách
            </span>
          </div>

          <div className="rounded-xl bg-stone-50 p-4 border border-stone-100">
            <span className="block text-[11px] text-stone-400 font-medium">Thực đơn áp dụng:</span>
            <span className="font-bold text-stone-900 text-sm mt-0.5 truncate block">
              {order.menuNameSnapshot || 'Thực đơn tự chọn'}
            </span>
            <span className="text-stone-500 tabular-nums">{order.items.length} món ăn</span>
          </div>

          <div className="rounded-xl bg-stone-50 p-4 border border-stone-100">
            <span className="block text-[11px] text-stone-400 font-medium">Tổng giá trị tiệc:</span>
            <span className="font-bold text-amber-900 text-lg mt-0.5 block tabular-nums">
              {formatVnd(order.totalAmount)}
            </span>
          </div>
        </div>

        {/* Location & Note */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-200">
            <strong className="text-stone-900 font-semibold block mb-0.5">Địa điểm tổ chức:</strong>
            <span className="text-stone-700">{order.eventLocation || 'Chưa cung cấp'}
              {order.eventLatitude != null && order.eventLongitude != null && (
                <a className="ml-2 text-amber-800 underline" target="_blank" rel="noreferrer"
                  href={`https://www.google.com/maps?q=${order.eventLatitude},${order.eventLongitude}`}>
                  Xem Google Maps
                </a>
              )}</span>
          </div>

          {order.note ? (
            <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-200 text-xs text-stone-700">
              <strong className="text-stone-900 font-semibold block mb-0.5">Ghi chú từ khách hàng:</strong> {order.note}
            </div>
          ) : (
            <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-200 text-xs text-stone-400 italic">
              Không có ghi chú thêm từ khách hàng
            </div>
          )}
        </div>
      </div>

      {/* Two Columns: Dishes Snapshot & Reservation Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Dishes Snapshot Table (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="font-bold text-base text-stone-900 tracking-tight">
              Chi tiết món ăn bàn tiệc ({order.items.length} món)
            </h3>
          </div>

          <div className="divide-y divide-stone-100">
            {order.items.map((it, idx) => (
              <div key={it.id} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="w-5 text-center font-bold text-stone-400 tabular-nums">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="font-bold text-stone-900">{it.dishNameSnapshot}</div>
                    <div className="text-[11px] text-stone-500 tabular-nums">
                      {formatVnd(it.unitPriceSnapshot)} x {it.quantityPerTable} phần/bàn
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-bold text-stone-900 tabular-nums">{formatVnd(it.lineTotal)}</div>
                  <div className="text-[10px] text-stone-400 tabular-nums">Tổng: {it.totalQuantity} phần</div>
                </div>
              </div>
            ))}
          </div>

          {order.discountAmount && order.discountAmount > 0 ? (
            <div className="border-t border-stone-200 pt-3 space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between items-center text-stone-600">
                <span>Tạm tính ({order.tableCount} bàn):</span>
                <span className="font-semibold text-stone-900 tabular-nums">
                  {formatVnd(order.subtotalAmount || order.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between items-center text-emerald-700 bg-emerald-50/70 px-2.5 py-1.5 rounded-lg border border-emerald-200/50">
                <span className="font-medium flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  <span>Mã ưu đãi ({order.voucherCode}):</span>
                </span>
                <span className="font-bold tabular-nums">-{formatVnd(order.discountAmount)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-1 text-sm font-bold text-stone-900">
                <span>Tổng thanh toán:</span>
                <span className="text-xl font-bold text-amber-900 tabular-nums">
                  {formatVnd(order.totalAmount)}
                </span>
              </div>
            </div>
          ) : (
            <div className="border-t border-stone-200 pt-3 flex justify-between items-baseline text-sm font-bold text-stone-900">
              <span>Tổng cộng:</span>
              <span className="text-xl font-bold text-amber-900 tabular-nums">
                {formatVnd(order.totalAmount)}
              </span>
            </div>
          )}
        </div>

        {/* Right Column: Reservation & Audit Trail (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Reservation Card */}
          {order.reservation && (
            <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-emerald-600" />
                  <h3 className="font-bold text-sm text-stone-900 tracking-tight">
                    Giữ chỗ kho nguyên liệu
                  </h3>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    order.reservation.status === 'ACTIVE'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : order.reservation.status === 'FULFILLED'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : order.reservation.status === 'EXPIRED'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : 'bg-stone-100 text-stone-600 border-stone-200'
                  }`}
                >
                  {order.reservation.status === 'ACTIVE'
                    ? 'Đang giữ chỗ'
                    : order.reservation.status === 'FULFILLED'
                    ? 'Đã xuất dùng'
                    : order.reservation.status === 'EXPIRED'
                    ? 'Đã hết hạn'
                    : 'Đã giải phóng'}
                </span>
              </div>

              <div className="text-xs text-stone-600 space-y-1">
                <div>Hạn giữ kho: <strong className="text-stone-900">{formatDateTimeVn(order.reservation.expiresAt)}</strong></div>
                {order.reservation.releasedAt && (
                  <div className="text-rose-600 font-medium">
                    Đã giải phóng kho: {formatDateTimeVn(order.reservation.releasedAt)}
                  </div>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-stone-100 rounded-xl border border-stone-200 p-2 bg-stone-50/70 text-xs scrollbar-thin">
                {order.reservation.items.map((resItem) => (
                  <div key={resItem.id} className="py-2 px-2 flex items-center justify-between gap-2 hover:bg-white rounded-lg transition-colors">
                    <span className="text-stone-800 font-medium truncate pr-2">{resItem.ingredientName}</span>
                    <span className="font-bold text-amber-900 bg-white border border-stone-200/90 px-2.5 py-0.5 rounded-lg shrink-0 shadow-2xs tabular-nums whitespace-nowrap">
                      {formatQuantity(resItem.reservedQuantity ?? resItem.quantity)} {resItem.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audit Log Card */}
          <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
              <History className="h-4 w-4 text-amber-700" />
              <h3 className="font-bold text-sm text-stone-900 tracking-tight">
                Nhật ký thay đổi trạng thái (Audit Trail)
              </h3>
            </div>

            <div className="space-y-4">
              {order.statusHistories.map((hist) => (
                <div
                  key={hist.id}
                  className="relative pl-5 pb-2 text-xs border-l-2 border-amber-300 last:border-transparent"
                >
                  <div className="absolute -left-[5px] top-0 h-2.5 w-2.5 rounded-full bg-amber-600 ring-2 ring-amber-100" />
                  <div className="font-bold text-stone-900">
                    {hist.fromStatus ? `${hist.fromStatus} → ` : ''}
                    <span className="text-amber-900">{hist.toStatus}</span>
                  </div>
                  <div className="text-[11px] text-stone-400 mt-0.5 tabular-nums">
                    {formatDateTimeVn(hist.createdAt)}
                  </div>
                  {hist.reason && (
                    <div className="text-stone-700 bg-stone-50 border border-stone-200/80 rounded-lg p-2 mt-1.5 text-[11px] leading-relaxed">
                      "{hist.reason}"
                    </div>
                  )}
                  <div className="text-[10px] text-stone-400 mt-1 flex items-center gap-1">
                    <span>Thực hiện bởi:</span>
                    <strong className="text-stone-600 font-medium">{hist.changedByName}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Admin Cancel Modal */}
      {cancelModalOpen && canCancel &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h3 className="font-bold text-base text-stone-900">
                Quản trị viên hủy đơn tiệc
              </h3>
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="p-1 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Thao tác hủy đơn <strong>{order.orderCode}</strong> sẽ lập tức giải phóng toàn bộ nguyên liệu đã giữ trong kho về lại tồn khả dụng.
            </p>

            <form onSubmit={handleAdminCancelOrder} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-stone-700">
                  Lý do hủy đơn tiệc (Bắt buộc):
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Nhập lý do nghiệp vụ..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 p-2.5 text-xs focus:border-amber-600 focus:outline-none shadow-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(false)}
                  className="rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-700 shadow-xs"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={cancelling}
                  className="rounded-xl bg-rose-700 hover:bg-rose-800 text-white px-4 py-2 text-xs font-semibold shadow-xs"
                >
                  {cancelling ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
