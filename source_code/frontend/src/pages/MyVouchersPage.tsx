import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Copy,
  Check,
  Clock,
  Sparkles,
  History,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { voucherService } from '../services/voucherService';
import type { CustomerVoucherDto, CustomerVoucherUsageDto } from '../services/types';
import { formatVnd, formatDateTimeVn } from '../hooks/useFormatters';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';

export const MyVouchersPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'available' | 'history'>('available');
  const [vouchers, setVouchers] = useState<CustomerVoucherDto[]>([]);
  const [usages, setUsages] = useState<CustomerVoucherUsageDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const [availRes, usageRes] = await Promise.all([
          voucherService.getAvailableVouchers(),
          voucherService.getMyVoucherUsages(),
        ]);
        if (!mounted) return;
        setVouchers(availRes || []);
        setUsages(usageRes || []);
      } catch (err) {
        if (mounted) {
          setError(extractErrorMessage(err, 'Không thể tải kho mã ưu đãi'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    showToast(`Đã sao chép mã ${code}. Bạn có thể dán khi xác nhận đặt tiệc.`, 'success');
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-up-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 flex items-center gap-2.5">
            <Ticket className="h-6 w-6 text-amber-700" />
            Kho mã ưu đãi của tôi
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Tổng hợp các mã giảm giá tiệc đang mở và lịch sử sử dụng ưu đãi trên tài khoản của bạn.
          </p>
        </div>

        <Link
          to="/menus"
          className="inline-flex items-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-4 py-2.5 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <span>Đặt tiệc áp dụng ưu đãi</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200">
        <button
          type="button"
          onClick={() => setActiveTab('available')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'available'
              ? 'border-amber-700 text-amber-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Mã ưu đãi khả dụng ({vouchers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'history'
              ? 'border-amber-700 text-amber-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <History className="h-4 w-4" />
          <span>Lịch sử đã sử dụng ({usages.length})</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-stone-500">
          <Loader2 className="h-7 w-7 animate-spin text-amber-700 mb-2" />
          <span className="text-xs font-medium">Đang tải kho mã ưu đãi...</span>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-800 text-sm">
          <AlertCircle className="h-6 w-6 mx-auto mb-2 text-rose-600" />
          {error}
        </div>
      ) : activeTab === 'available' ? (
        vouchers.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center text-stone-500">
            <Ticket className="h-10 w-10 mx-auto text-stone-300 mb-3" />
            <p className="font-semibold text-stone-800">Hiện chưa có mã ưu đãi nào khả dụng</p>
            <p className="text-xs text-stone-400 mt-1">
              Vui lòng quay lại sau hoặc theo dõi các chương trình khuyến mãi mới từ BanquetHub.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {vouchers.map((v) => {
              const quotaPct =
                v.usageLimit && v.usageLimit > 0
                  ? Math.min(100, Math.round((v.usedCount / v.usageLimit) * 100))
                  : null;
              return (
                <div
                  key={v.id}
                  className={`rounded-2xl border bg-white p-5 shadow-xs flex flex-col justify-between gap-4 transition-[color,background-color,border-color,box-shadow] ${
                    v.usable
                      ? 'border-stone-200 hover:border-amber-300'
                      : 'border-stone-200/70 bg-stone-50/70 opacity-80'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-mono text-xs font-bold tracking-wider">
                          {v.code}
                        </span>
                        <h3 className="font-bold text-stone-900 text-base mt-2">{v.name}</h3>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-lg font-extrabold text-amber-800 tabular-nums">
                          {v.discountType === 'PERCENTAGE'
                            ? `Giảm ${v.discountValue}%`
                            : `Giảm ${formatVnd(v.discountValue)}`}
                        </span>
                        {v.discountType === 'PERCENTAGE' && v.maxDiscountAmount ? (
                          <p className="text-[11px] text-stone-500 tabular-nums">
                            Tối đa {formatVnd(v.maxDiscountAmount)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {v.description && (
                      <p className="text-xs text-stone-600 leading-relaxed">{v.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500 pt-1">
                      <span>
                        Đơn tối thiểu:{' '}
                        <strong className="text-stone-800 tabular-nums">
                          {v.minOrderAmount > 0 ? formatVnd(v.minOrderAmount) : 'Không yêu cầu'}
                        </strong>
                      </span>
                      <span>
                        Lượt cá nhân:{' '}
                        <strong className="text-stone-800 tabular-nums">
                          {v.usedByCurrentUser}/{v.limitPerUser}
                        </strong>
                      </span>
                      {v.endDate && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-stone-400" />
                          HSD: {formatDateTimeVn(v.endDate)}
                        </span>
                      )}
                    </div>

                    {quotaPct !== null && (
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[10px] text-stone-500 font-medium">
                          <span>Đã sử dụng {v.usedCount}/{v.usageLimit} lượt toàn hệ thống</span>
                          <span className="tabular-nums">{quotaPct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-600"
                            style={{ width: `${quotaPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                    {v.usable ? (
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Sẵn sàng áp dụng khi đặt tiệc
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-rose-600">
                        {v.ineligibleReason || 'Chưa đủ điều kiện áp dụng'}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopy(v.code)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-amber-50 hover:border-amber-300 text-xs font-semibold text-stone-800 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedCode === v.code ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-amber-700" />
                          <span>Sao chép mã</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : usages.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center text-stone-500">
          <History className="h-10 w-10 mx-auto text-stone-300 mb-3" />
          <p className="font-semibold text-stone-800">Bạn chưa sử dụng mã ưu đãi nào</p>
          <p className="text-xs text-stone-400 mt-1">
            Lịch sử các đơn tiệc đã áp dụng voucher sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4 whitespace-nowrap">Mã ưu đãi</th>
                  <th className="py-3 px-4">Chương trình</th>
                  <th className="py-3 px-4 whitespace-nowrap">Mã đơn tiệc</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Giá trị đơn</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Số tiền giảm</th>
                  <th className="py-3 px-4 whitespace-nowrap">Thời gian áp dụng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {usages.map((u) => (
                  <tr key={u.id} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-amber-900 whitespace-nowrap">
                      {u.voucherCode}
                    </td>
                    <td className="py-3 px-4 font-medium text-stone-800">{u.voucherName}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <Link
                        to={`/orders/${u.orderId}`}
                        className="font-semibold text-amber-800 hover:underline tabular-nums"
                      >
                        {u.orderCode}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-stone-700 tabular-nums whitespace-nowrap">
                      {formatVnd(u.orderTotalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                      -{formatVnd(u.discountAmount)}
                    </td>
                    <td className="py-3 px-4 text-stone-500 tabular-nums whitespace-nowrap">
                      {formatDateTimeVn(u.usedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
