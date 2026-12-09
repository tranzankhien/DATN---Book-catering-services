import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowLeft, Ban, Copy, RefreshCw, RotateCcw, X } from 'lucide-react';
import { extractErrorMessage } from '../../services/apiClient';
import { orderService } from '../../services/orderService';
import { notifyOrderUpdated } from '../../lib/orderEvents';
import { formatDateTimeVn } from '../../hooks/useFormatters';
import { useToast } from '../../hooks/useToast';
import type { OrderDto } from '../../services/types';
import type { PaymentState } from '../../services/paymentService';

const usePendingCountdownNow = (
  order: OrderDto,
  paymentSnapshot?: PaymentState
): number => {
  const [now, setNow] = useState(() => Date.now());

  const hasLiveExpiry =
    order.orderStatus === 'PENDING_PAYMENT' &&
    order.paymentStatus === 'UNPAID' &&
    Boolean(order.paymentExpiresAt && Date.parse(order.paymentExpiresAt) > Date.now());

  const hasPendingAttempt = Boolean(
    paymentSnapshot?.orderId === order.id &&
      paymentSnapshot.transactions.some(
        (attempt) => attempt.status === 'PENDING' && Date.parse(attempt.expiresAt) > Date.now()
      )
  );

  useEffect(() => {
    setNow(Date.now());
  }, [order.id, order.orderStatus, order.paymentExpiresAt, paymentSnapshot]);

  useEffect(() => {
    if (!hasLiveExpiry && !hasPendingAttempt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasLiveExpiry, hasPendingAttempt]);

  return now;
};

interface CustomerOrderHeaderSectionProps {
  order: OrderDto;
  paymentSnapshot?: PaymentState;
  canSubmitPaidCancelRequest: boolean;
  onCopyOrderCode: () => void;
  onReorder: () => void;
  onOpenRequestModal: () => void;
  onOrderCancelled: (updated: OrderDto) => void;
}

export const CustomerOrderHeaderSection: React.FC<CustomerOrderHeaderSectionProps> = ({
  order,
  paymentSnapshot,
  canSubmitPaidCancelRequest,
  onCopyOrderCode,
  onReorder,
  onOpenRequestModal,
  onOrderCancelled,
}) => {
  const { showToast } = useToast();
  const now = usePendingCountdownNow(order, paymentSnapshot);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const isExpired =
    order.orderStatus === 'EXPIRED' ||
    (order.orderStatus === 'PENDING_PAYMENT' &&
      Boolean(order.paymentExpiresAt) &&
      Date.parse(order.paymentExpiresAt!) <= now);

  const currentPayment = paymentSnapshot?.orderId === order.id ? paymentSnapshot : undefined;
  const eligibleToCancel =
    order.orderStatus === 'PENDING_PAYMENT' &&
    order.paymentStatus === 'UNPAID' &&
    Boolean(order.paymentExpiresAt && Date.parse(order.paymentExpiresAt) > now);
  const hasOpenAttempt = currentPayment?.transactions.some(
    (attempt) => attempt.status === 'PENDING' && Date.parse(attempt.expiresAt) > now
  );
  const cancellationHint = hasOpenAttempt
    ? 'Phiên thanh toán đang mở. Hệ thống sẽ tự động đối soát SePay trước khi hủy đơn.'
    : '';
  const canCancel = eligibleToCancel;

  const handleCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCancel) return;
    try {
      setCancelling(true);
      const updated = await orderService.cancelOrder(
        order.id,
        cancelReason.trim() || 'Khách hàng yêu cầu hủy đơn'
      );
      onOrderCancelled(updated);
      setCancelModalOpen(false);
      notifyOrderUpdated(order.id, 'ORDER_CANCELLED');
      showToast('Đơn đặt tiệc đã được hủy thành công và giải phóng nguyên liệu kho.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-stone-100 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 tabular-nums">{order.orderCode}</h1>
            <button
              type="button"
              onClick={onCopyOrderCode}
              className="rounded-lg p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              title="Sao chép mã đơn"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Thời gian khởi tạo: {formatDateTimeVn(order.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              order.orderStatus === 'PENDING_PAYMENT'
                ? isExpired
                  ? 'bg-stone-100 text-stone-500 border-stone-300'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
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
            {order.orderStatus === 'PENDING_PAYMENT'
              ? isExpired
                ? 'Hết hạn giữ chỗ'
                : 'Chờ thanh toán (Giữ kho 15p)'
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

          <button
            type="button"
            onClick={onReorder}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            title="Khôi phục lại danh sách món và số bàn vào Bàn Phối Món"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-700" />
            <span>Tái tạo đơn tiệc này</span>
          </button>

          {eligibleToCancel && (
            <button
              type="button"
              disabled={!canCancel}
              aria-describedby={cancellationHint ? 'cancel-order-hint' : undefined}
              onClick={() => setCancelModalOpen(true)}
              className="rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hủy đơn tiệc
            </button>
          )}
          {canSubmitPaidCancelRequest && (
            <button
              type="button"
              onClick={onOpenRequestModal}
              className="rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              Gửi yêu cầu hủy &amp; hoàn tiền
            </button>
          )}
        </div>
      </div>

      {eligibleToCancel && cancellationHint && (
        <p id="cancel-order-hint" className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {cancellationHint}
        </p>
      )}

      {cancelModalOpen &&
        canCancel &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-stone-950/65 flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <h3 className="font-bold text-base text-stone-900">
                  Xác nhận hủy đơn tiệc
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
                Quý khách có chắc chắn muốn hủy đơn tiệc <strong>{order.orderCode}</strong> không?
                Toàn bộ nguyên liệu đang giữ trong kho sẽ được lập tức giải phóng về lại tồn khả dụng.
              </p>

              <form onSubmit={handleCancelOrder} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-stone-700">
                    Lý do hủy đơn tiệc:
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Nhập lý do thay đổi kế hoạch..."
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
                    className="rounded-xl bg-rose-700 hover:bg-rose-800 text-white px-4 py-2 text-xs font-semibold shadow-xs disabled:opacity-50"
                  >
                    {cancelling ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

interface AdminOrderHeaderSectionProps {
  order: OrderDto;
  paymentSnapshot?: PaymentState;
  onCopyOrderCode: () => void;
  onRefresh: () => void;
  onOrderCancelled: (updated: OrderDto) => void;
}

export const AdminOrderHeaderSection: React.FC<AdminOrderHeaderSectionProps> = ({
  order,
  paymentSnapshot,
  onCopyOrderCode,
  onRefresh,
  onOrderCancelled,
}) => {
  const { showToast } = useToast();
  const now = usePendingCountdownNow(order, paymentSnapshot);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const currentPayment = paymentSnapshot?.orderId === order.id ? paymentSnapshot : undefined;
  const eligibleToCancel =
    order.orderStatus === 'PENDING_PAYMENT' &&
    order.paymentStatus === 'UNPAID' &&
    Boolean(order.paymentExpiresAt && Date.parse(order.paymentExpiresAt) > now);
  const hasOpenAttempt = currentPayment?.transactions.some(
    (attempt) => attempt.status === 'PENDING' && Date.parse(attempt.expiresAt) > now
  );
  const cancelHint = hasOpenAttempt
    ? 'Phiên SePay đang mở. Hệ thống sẽ tự động đối soát SePay trước khi hủy.'
    : '';
  const canCancel = eligibleToCancel;

  useEffect(() => {
    if (!canCancel) setCancelModalOpen(false);
  }, [canCancel]);

  const handleAdminCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCancel || cancelling) return;
    if (!cancelReason.trim()) {
      showToast('Vui lòng nhập lý do hủy đơn tiệc', 'error');
      return;
    }
    try {
      setCancelling(true);
      const updated = await orderService.adminCancelOrder(order.id, cancelReason.trim());
      onOrderCancelled(updated);
      setCancelModalOpen(false);
      showToast('Quản trị viên đã hủy đơn tiệc thành công.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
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
              onClick={onCopyOrderCode}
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
            onClick={onRefresh}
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

      {cancelModalOpen &&
        canCancel &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-stone-950/65 flex items-center justify-center p-4 animate-fade-in">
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
    </>
  );
};
