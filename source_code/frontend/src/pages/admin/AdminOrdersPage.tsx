import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  Search,
  Filter,
  Calendar,
  Clock,
  ArrowRight,
  Eye,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock4,
  AlertCircle,
  AlertTriangle,
  X,
} from 'lucide-react';
import { orderService } from '../../services/orderService';
import type { CancellationRequestDto, OrderDto, OrderStatus, PaymentStatus } from '../../services/types';
import { formatVnd, formatDateTimeVn } from '../../hooks/useFormatters';
import { LoadingState, ErrorState } from '../../components/StatusStates';
import { extractErrorMessage } from '../../services/apiClient';
import { Pagination } from '../../components/common/Pagination';
import { subscribeOrderUpdated } from '../../lib/orderEvents';
import {
  DateRangePicker,
  parseIsoDateRange,
  toIsoDateString,
} from '@/components/arc/date-range-picker/date-range-picker';

export const AdminOrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const requestSequence = useRef(0);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [keyword, setKeyword] = useState<string>('');
  const requestedOrderStatus = search.get('orderStatus');
  const orderStatus = ['PENDING_PAYMENT', 'PAID', 'PREPARING', 'COMPLETED', 'CANCELLED', 'EXPIRED'].includes(requestedOrderStatus ?? '')
    ? requestedOrderStatus as OrderStatus : '';
  const awaitingPayment = search.get('awaitingPayment') === 'true';
  const hasCancellationRequest = search.get('hasCancellationRequest') === 'true';
  const paymentStatus: PaymentStatus | undefined = search.get('paymentStatus') === 'UNPAID' ? 'UNPAID' : undefined;
  const [openCancelRequests, setOpenCancelRequests] = useState<CancellationRequestDto[]>([]);
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalElements, setTotalElements] = useState<number>(0);

  const fetchOpenCancellationRequests = async () => {
    try {
      const reqPage = await orderService.getAdminCancellationRequests({ page: 0, size: 50 });
      setOpenCancelRequests(
        (reqPage?.content || []).filter(
          (r) => r.status === 'PENDING_REVIEW' || r.status === 'APPROVED_REFUND_PENDING'
        )
      );
    } catch {
      // keep silent if request list fails
    }
  };

  const fetchOrders = async () => {
    const request = ++requestSequence.current;
    try {
      setLoading(true);
      setError(null);
      const res = await orderService.getAdminOrders({
        keyword: keyword.trim() || undefined,
        orderStatus: orderStatus || undefined,
        paymentStatus,
        awaitingPayment: awaitingPayment || undefined,
        hasCancellationRequest: hasCancellationRequest || undefined,
        fromDate: fromDate ? `${fromDate}T00:00:00+07:00` : undefined,
        toDate: toDate ? `${toDate}T23:59:59.999999+07:00` : undefined,
        page,
        size: pageSize,
      });
      if (request !== requestSequence.current) return;
      setOrders(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      if (request === requestSequence.current) setError(extractErrorMessage(err));
    } finally {
      if (request === requestSequence.current) setLoading(false);
    }
  };

  useEffect(() => {
    void fetchOrders();
    void fetchOpenCancellationRequests();
    const unsubscribe = subscribeOrderUpdated(() => {
      void fetchOrders();
      void fetchOpenCancellationRequests();
    });
    const handleFocus = () => {
      void fetchOrders();
      void fetchOpenCancellationRequests();
    };
    window.addEventListener('focus', handleFocus);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchOrders();
        void fetchOpenCancellationRequests();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      requestSequence.current++;
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [keyword, orderStatus, paymentStatus, awaitingPayment, hasCancellationRequest, fromDate, toDate, page, pageSize]);

  const getOrderStatusBadge = (st: OrderStatus) => {
    switch (st) {
      case 'PENDING_PAYMENT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <Clock4 className="h-3 w-3 text-amber-600" />
            <span>Chờ thanh toán (15p)</span>
          </span>
        );
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
            <span>Đã thanh toán</span>
          </span>
        );
      case 'PREPARING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
            <RefreshCw className="h-3 w-3 text-blue-600 animate-spin" />
            <span>Đang chuẩn bị tiệc</span>
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-stone-100 text-stone-700 border border-stone-200">
            <CheckCircle2 className="h-3 w-3 text-stone-600" />
            <span>Hoàn thành</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
            <XCircle className="h-3 w-3 text-rose-600" />
            <span>Đã hủy</span>
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-stone-100 text-stone-500 border border-stone-300">
            <AlertCircle className="h-3 w-3 text-stone-400" />
            <span>Hết hạn giữ chỗ</span>
          </span>
        );
      default:
        return <span>{st}</span>;
    }
  };

  return (
    <div className="w-full max-w-[1720px] mx-auto space-y-8 animate-fade-up-1">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
            <ClipboardList className="h-4 w-4" />
            <span>Phân hệ quản lý đơn đặt tiệc</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-stone-900 tracking-tight mt-1">
            Quản lý đơn đặt tiệc
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Theo dõi, xử lý và giám sát trạng thái hợp đồng tiệc, thanh toán và lệnh giữ kho nguyên liệu.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-stone-600 shadow-xs">
            Tổng số: <strong className="text-amber-900 font-bold">{totalElements}</strong> đơn tiệc
          </div>

          <button
            type="button"
            onClick={() => {
              void fetchOrders();
              void fetchOpenCancellationRequests();
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-colors shadow-xs cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-amber-600' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Customer Cancellation Request Alert Banner */}
      {openCancelRequests.length > 0 && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50/90 p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2.5 text-xs text-rose-950">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Thông báo: Có {openCancelRequests.length} đơn tiệc đang yêu cầu hủy / chờ hoàn tiền
                </p>
                <p className="text-rose-800 mt-0.5">
                  Các đơn bên dưới đã được đánh dấu nổi bật. Vui lòng kiểm tra lý do và duyệt hoàn kho / hoàn tiền kịp thời.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(search);
                if (hasCancellationRequest) {
                  next.delete('hasCancellationRequest');
                } else {
                  next.set('hasCancellationRequest', 'true');
                }
                setSearch(next);
                setPage(0);
              }}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-center ${hasCancellationRequest
                ? 'border border-rose-300 bg-white text-rose-800 hover:bg-rose-100'
                : 'bg-rose-700 text-white hover:bg-rose-800'
                }`}
            >
              {hasCancellationRequest ? 'Hiển thị tất cả đơn' : `Lọc ${openCancelRequests.length} đơn yêu cầu hủy`}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {openCancelRequests.slice(0, 6).map((req) => (
              <Link
                key={req.id}
                to={`/admin/orders/${req.orderId}`}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-100/60 px-3 py-1.5 text-xs text-stone-800 transition-colors shadow-2xs"
              >
                <span className="font-bold text-rose-800 tabular-nums">{req.orderCode}</span>
                <span className="text-stone-600">{req.customerName}</span>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                  {req.status === 'PENDING_REVIEW' ? 'Chờ duyệt hủy' : 'Chờ hoàn tiền'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              placeholder="Mã đơn (ORD-...), tên, số điện thoại..."
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(0);
              }}
              className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-600 transition-colors"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={orderStatus}
            onChange={(e) => {
              setSearch(e.target.value ? { orderStatus: e.target.value } : {});
              setPage(0);
            }}
            className="px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 bg-white font-medium text-stone-700 focus:outline-none focus:border-amber-600 shadow-xs"
          >
            <option value="">Tất cả trạng thái đơn</option>
            <option value="PENDING_PAYMENT">Chờ thanh toán (PENDING_PAYMENT)</option>
            <option value="PAID">Đã thanh toán (PAID)</option>
            <option value="PREPARING">Đang chuẩn bị (PREPARING)</option>
            <option value="COMPLETED">Hoàn thành (COMPLETED)</option>
            <option value="CANCELLED">Đã hủy (CANCELLED)</option>
            <option value="EXPIRED">Hết hạn (EXPIRED)</option>
          </select>

          <DateRangePicker
            label="Khoảng ngày tổ chức"
            placeholder="Chọn khoảng ngày tiệc"
            value={parseIsoDateRange(fromDate, toDate)}
            onChange={(range) => {
              setFromDate(toIsoDateString(range.start));
              setToDate(toIsoDateString(range.end));
              setPage(0);
            }}
          />

          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(search);
              if (hasCancellationRequest) {
                next.delete('hasCancellationRequest');
              } else {
                next.set('hasCancellationRequest', 'true');
              }
              setSearch(next);
              setPage(0);
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${hasCancellationRequest
              ? 'border-rose-400 bg-rose-600 text-white shadow-xs'
              : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-800'
              }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Yêu cầu hủy ({openCancelRequests.length})</span>
          </button>

          {(keyword || orderStatus || fromDate || toDate || hasCancellationRequest) && (
            <button
              type="button"
              onClick={() => {
                setKeyword('');
                setFromDate('');
                setToDate('');
                setSearch({});
                setPage(0);
              }}
              className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer ml-auto"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase tracking-wider font-semibold text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Mã đơn</th>
                <th className="py-3.5 px-4">Khách hàng</th>
                <th className="py-3.5 px-4">Ngày giờ tổ chức</th>
                <th className="py-3.5 px-4 text-center">Quy mô</th>
                <th className="py-3.5 px-4 text-right">Tổng giá trị</th>
                <th className="py-3.5 px-4 text-center">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-stone-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-amber-600 mb-2" />
                    <span className="font-medium">Đang tải danh sách đơn đặt tiệc...</span>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-stone-400">
                    <ClipboardList className="h-8 w-8 mx-auto text-stone-300 mb-2" />
                    <p className="font-semibold text-stone-600 text-sm">Không tìm thấy đơn tiệc nào</p>
                    <p className="text-xs text-stone-400 mt-1">Thử thay đổi từ khóa hoặc bộ lọc trạng thái</p>
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const matchedOpenReq = openCancelRequests.find((r) => r.orderId === ord.id);
                  const cancelReqStatus = ord.openCancellationRequestStatus || matchedOpenReq?.status;
                  const cancelReqReason = ord.openCancellationReason || matchedOpenReq?.reason;
                  const hasOpenCancel =
                    cancelReqStatus === 'PENDING_REVIEW' || cancelReqStatus === 'APPROVED_REFUND_PENDING';

                  return (
                    <tr
                      key={ord.id}
                      className={`transition-colors group cursor-pointer ${hasOpenCancel
                        ? 'bg-rose-50/45 hover:bg-rose-50/80 border-l-4 border-l-rose-600'
                        : 'hover:bg-amber-50/30'
                        }`}
                      onClick={() => navigate(`/admin/orders/${ord.id}`)}
                    >
                      <td className="py-3.5 px-4 font-bold text-stone-900 bg-stone-50/40 whitespace-nowrap tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <span>{ord.orderCode}</span>
                          {hasOpenCancel && (
                            <span
                              className="inline-flex h-2 w-2 rounded-full bg-rose-600"
                              title="Đơn tiệc đang có yêu cầu hủy cần xử lý"
                            />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-stone-900 group-hover:text-amber-800 transition-colors">
                          {ord.customerName}
                        </div>
                        <div className="text-[11px] text-stone-400 font-normal tabular-nums">
                          {ord.customerPhone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-stone-700 whitespace-nowrap tabular-nums">
                        {formatDateTimeVn(ord.eventDateTime)}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-stone-800 whitespace-nowrap tabular-nums">
                        {ord.tableCount} bàn
                        {ord.guestCount && (
                          <span className="block text-[10px] text-stone-400 font-normal tabular-nums">
                            ~{ord.guestCount} khách
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-amber-900 text-sm whitespace-nowrap tabular-nums">
                        {formatVnd(ord.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          {getOrderStatusBadge(ord.orderStatus)}
                          {cancelReqStatus === 'PENDING_REVIEW' && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300"
                              title={cancelReqReason ? `Lý do hủy: ${cancelReqReason}` : undefined}
                            >
                              <AlertTriangle className="h-2.5 w-2.5 text-rose-700" />
                              <span>Yêu cầu hủy (Chờ duyệt)</span>
                            </span>
                          )}
                          {cancelReqStatus === 'APPROVED_REFUND_PENDING' && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300"
                              title={cancelReqReason ? `Lý do hủy: ${cancelReqReason}` : undefined}
                            >
                              <AlertTriangle className="h-2.5 w-2.5 text-amber-700" />
                              <span>Đã duyệt hủy — Chờ hoàn tiền</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <Link
                          to={`/admin/orders/${ord.id}`}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${hasOpenCancel
                            ? 'border-rose-300 bg-rose-600 text-white hover:bg-rose-700'
                            : 'border-stone-200 hover:bg-amber-50 hover:text-amber-900 text-stone-600'
                            }`}
                        >
                          <Eye className="h-3 w-3" />
                          <span>{hasOpenCancel ? 'Xử lý hủy' : 'Chi tiết'}</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && !error && totalElements > 0 && (
          <div className="p-4 border-t border-stone-100">
            <Pagination
              currentPage={page + 1}
              totalItems={totalElements}
              pageSize={pageSize}
              onPageChange={(p) => setPage(p - 1)}
              onPageSizeChange={(s) => {
                setPageSize(s);
                setPage(0);
              }}
              pageSizeOptions={[10, 20, 50]}
              itemLabel="đơn tiệc"
            />
          </div>
        )}
      </div>
    </div>
  );
};
