import React, { useEffect, useState } from 'react';
import {
  SlidersHorizontal,
  CalendarCheck2,
  Clock,
  Save,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { bookingSettingsService } from '../../services/bookingSettingsService';
import type { ServiceSlotDto, UpdateBookingSettingsRequest } from '../../services/types';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';

const STATUS_OPTIONS: Array<{ value: string; label: string; hint: string }> = [
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán (15 phút giữ chỗ)', hint: 'Tránh nhận vượt công suất khi khách đang quét QR' },
  { value: 'PAID', label: 'Đã thanh toán', hint: 'Đơn đã xác nhận thanh toán thành công' },
  { value: 'PREPARING', label: 'Đang chuẩn bị / Nấu tiệc', hint: 'Đơn đang được bếp thực hiện' },
  { value: 'COMPLETED', label: 'Đã hoàn thành', hint: 'Tính cả đơn đã phục vụ xong trong ngày' },
];

export const AdminBookingSettingsPage: React.FC = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatedMeta, setUpdatedMeta] = useState<{ by?: string | null; at?: string | null }>({});

  const [form, setForm] = useState<UpdateBookingSettingsRequest>({
    dailyLimitEnabled: true,
    maxOrdersPerDay: 15,
    slotLimitEnabled: true,
    maxOrdersPerSlot: 6,
    countedStatuses: ['PENDING_PAYMENT', 'PAID', 'PREPARING'],
    serviceHoursEnabled: true,
    serviceStartTime: '07:30',
    serviceEndTime: '21:30',
    minLeadTimeHours: 24,
    maxAdvanceBookingDays: 90,
    table10PortionIncreasePercent: 60,
    table10PriceIncreasePercent: 60,
    serviceSlots: [],
  });

  const loadSettings = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const data = await bookingSettingsService.getAdminBookingSettings();
      setForm({
        dailyLimitEnabled: data.dailyLimitEnabled,
        maxOrdersPerDay: data.maxOrdersPerDay,
        slotLimitEnabled: data.slotLimitEnabled,
        maxOrdersPerSlot: data.maxOrdersPerSlot,
        countedStatuses: data.countedStatuses || ['PENDING_PAYMENT', 'PAID', 'PREPARING', 'COMPLETED'],
        serviceHoursEnabled: data.serviceHoursEnabled,
        serviceStartTime: data.serviceStartTime,
        serviceEndTime: data.serviceEndTime,
        minLeadTimeHours: data.minLeadTimeHours,
        maxAdvanceBookingDays: data.maxAdvanceBookingDays ?? 90,
        table10PortionIncreasePercent: data.table10PortionIncreasePercent ?? 60,
        table10PriceIncreasePercent: data.table10PriceIncreasePercent ?? 60,
        serviceSlots: data.serviceSlots || [],
      });
      setUpdatedMeta({ by: data.updatedBy, at: data.updatedAt });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Không thể tải cấu hình nhận tiệc.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const toggleStatus = (statusValue: string) => {
    setForm((prev) => {
      const exists = prev.countedStatuses.includes(statusValue);
      const next = exists
        ? prev.countedStatuses.filter((s) => s !== statusValue)
        : [...prev.countedStatuses, statusValue];
      return { ...prev, countedStatuses: next };
    });
  };

  const updateSlot = (idx: number, patch: Partial<ServiceSlotDto>) => {
    setForm((prev) => ({
      ...prev,
      serviceSlots: prev.serviceSlots.map((slot, i) => (i === idx ? { ...slot, ...patch } : slot)),
    }));
  };

  const addSlot = () => {
    const nextIdx = form.serviceSlots.length + 1;
    setForm((prev) => ({
      ...prev,
      serviceSlots: [
        ...prev.serviceSlots,
        {
          code: `SLOT_${nextIdx}`,
          name: `Ca phục vụ ${nextIdx}`,
          startTime: '14:30',
          endTime: '16:30',
          enabled: true,
        },
      ],
    }));
  };

  const removeSlot = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      serviceSlots: prev.serviceSlots.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (form.countedStatuses.length === 0) {
      setErrorMsg('Phải chọn ít nhất 1 trạng thái đơn tính vào hạn mức.');
      return;
    }
    if (form.minLeadTimeHours < 24 || form.minLeadTimeHours > 720) {
      setErrorMsg('Thời gian đặt trước tối thiểu phải nằm trong khoảng 24 đến 720 giờ.');
      return;
    }
    const maxAdv = form.maxAdvanceBookingDays ?? 90;
    if (maxAdv < 7 || maxAdv > 365) {
      setErrorMsg('Số ngày đặt trước tối đa phải nằm trong khoảng 7 đến 365 ngày.');
      return;
    }
    if (maxAdv * 24 < form.minLeadTimeHours) {
      setErrorMsg('Số ngày đặt trước tối đa (tính theo giờ) không được nhỏ hơn thời gian đặt trước tối thiểu.');
      return;
    }
    if (form.serviceStartTime >= form.serviceEndTime) {
      setErrorMsg('Giờ bắt đầu nhận tiệc phải sớm hơn giờ kết thúc.');
      return;
    }
    if (form.slotLimitEnabled && form.dailyLimitEnabled && form.maxOrdersPerSlot > form.maxOrdersPerDay) {
      setErrorMsg('Số đơn tối đa mỗi ca không được lớn hơn số đơn tối đa trong ngày.');
      return;
    }
    if (form.serviceSlots.length === 0) {
      setErrorMsg('Danh sách ca phục vụ không được để trống.');
      return;
    }
    for (const s of form.serviceSlots) {
      if (!s.code.trim() || !s.name.trim()) {
        setErrorMsg('Mã ca và tên ca phục vụ không được để trống.');
        return;
      }
      if (s.startTime >= s.endTime) {
        setErrorMsg(`Ca "${s.name}" phải có giờ bắt đầu sớm hơn giờ kết thúc.`);
        return;
      }
      if (s.enabled && (s.startTime < form.serviceStartTime || s.endTime > form.serviceEndTime)) {
        setErrorMsg(`Ca "${s.name}" (${s.startTime}–${s.endTime}) phải nằm trong khung giờ mở cửa (${form.serviceStartTime}–${form.serviceEndTime}).`);
        return;
      }
    }

    try {
      setSaving(true);
      const saved = await bookingSettingsService.updateAdminBookingSettings(form);
      setUpdatedMeta({ by: saved.updatedBy, at: saved.updatedAt });
      showToast('Đã lưu cấu hình công suất & giờ phục vụ tiệc thành công!', 'success');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Không thể lưu cấu hình nhận tiệc.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-stone-500">
        <Loader2 className="h-8 w-8 animate-spin text-amber-700 mb-3" />
        <p className="text-sm font-medium">Đang tải cấu hình tiếp nhận đơn tiệc...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-fade-up-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 flex items-center gap-2.5">
            <SlidersHorizontal className="h-7 w-7 text-amber-700" />
            <span>Cấu hình nhận tiệc &amp; công suất phục vụ</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Thiết lập giới hạn số lượng đơn tiệc theo ngày/ca phục vụ và khung giờ đón khách hợp lệ.
          </p>
        </div>
        {updatedMeta.at && (
          <div className="text-xs text-stone-500 bg-white border border-stone-200 rounded-xl px-3.5 py-2 shadow-2xs">
            Cập nhật lần cuối bởi <span className="font-semibold text-stone-800">{updatedMeta.by || 'Admin'}</span>
            <div className="text-[11px] text-stone-400">
              {new Date(updatedMeta.at).toLocaleString('vi-VN')}
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Card 1: ISS-01 Capacity Limits */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">1. Giới hạn công suất đơn tiệc (ISS-01)</h2>
              <p className="text-xs text-stone-500">Kiểm soát đồng thời tại bước xem trước và tạo đơn đặt tiệc.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-stone-800">Giới hạn theo ngày</span>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.dailyLimitEnabled}
                    onChange={(e) => setForm({ ...form, dailyLimitEnabled: e.target.checked })}
                    className="h-4 w-4 accent-amber-700 rounded"
                  />
                  <span className="text-xs font-semibold text-stone-700">
                    {form.dailyLimitEnabled ? 'Đang bật' : 'Tắt'}
                  </span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Số đơn tiệc tối đa / ngày
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  disabled={!form.dailyLimitEnabled}
                  value={form.maxOrdersPerDay}
                  onChange={(e) => setForm({ ...form, maxOrdersPerDay: Math.max(1, Number(e.target.value)) })}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-bold text-stone-900 disabled:bg-stone-100 disabled:text-stone-400 focus:border-amber-600 focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-stone-800">Giới hạn theo từng ca</span>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.slotLimitEnabled}
                    onChange={(e) => setForm({ ...form, slotLimitEnabled: e.target.checked })}
                    className="h-4 w-4 accent-amber-700 rounded"
                  />
                  <span className="text-xs font-semibold text-stone-700">
                    {form.slotLimitEnabled ? 'Đang bật' : 'Tắt'}
                  </span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Số đơn tiệc tối đa / mỗi ca
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  disabled={!form.slotLimitEnabled}
                  value={form.maxOrdersPerSlot}
                  onChange={(e) => setForm({ ...form, maxOrdersPerSlot: Math.max(1, Number(e.target.value)) })}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-bold text-stone-900 disabled:bg-stone-100 disabled:text-stone-400 focus:border-amber-600 focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-600">
              Trạng thái đơn được tính vào hạn mức chiếm suất
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STATUS_OPTIONS.map((opt) => {
                const checked = form.countedStatuses.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                      checked ? 'border-amber-300 bg-amber-50/50' : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStatus(opt.value)}
                      className="mt-0.5 h-4 w-4 accent-amber-700 rounded"
                    />
                    <div>
                      <div className="text-xs font-bold text-stone-900">{opt.label}</div>
                      <div className="text-[11px] text-stone-500">{opt.hint}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 2: ISS-02 Service Hours & Lead Time */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-stone-900">2. Khung giờ nhận phục vụ &amp; Lead Time (ISS-02)</h2>
                <p className="text-xs text-stone-500">Áp dụng theo múi giờ Việt Nam (Asia/Ho_Chi_Minh).</p>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.serviceHoursEnabled}
                onChange={(e) => setForm({ ...form, serviceHoursEnabled: e.target.checked })}
                className="h-4 w-4 accent-amber-700 rounded"
              />
              <span className="text-xs font-bold text-stone-800">
                {form.serviceHoursEnabled ? 'Bật giới hạn giờ' : 'Tắt giới hạn giờ'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Giờ mở cửa nhận tiệc</label>
              <input
                type="time"
                value={form.serviceStartTime}
                onChange={(e) => setForm({ ...form, serviceStartTime: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-900 focus:border-amber-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Giờ đóng cửa nhận tiệc</label>
              <input
                type="time"
                value={form.serviceEndTime}
                onChange={(e) => setForm({ ...form, serviceEndTime: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-900 focus:border-amber-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Đặt trước tối thiểu (giờ, 24–720)
              </label>
              <input
                type="number"
                min={24}
                max={720}
                value={form.minLeadTimeHours}
                onChange={(e) => setForm({ ...form, minLeadTimeHours: Math.max(24, Number(e.target.value) || 24) })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-bold text-stone-900 focus:border-amber-600 focus:outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Đặt trước tối đa (ngày, 7–365)
              </label>
              <input
                type="number"
                min={7}
                max={365}
                value={form.maxAdvanceBookingDays ?? 90}
                onChange={(e) => setForm({ ...form, maxAdvanceBookingDays: Math.min(365, Math.max(7, Number(e.target.value) || 90)) })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-bold text-stone-900 focus:border-amber-600 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {/* Service Slots Editor */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                Danh sách ca phục vụ trong ngày
              </h3>
              <button
                type="button"
                onClick={addSlot}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-amber-700" />
                <span>Thêm ca</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {form.serviceSlots.map((slot, idx) => (
                <div
                  key={`${slot.code}-${idx}`}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center rounded-xl border border-stone-200 bg-stone-50/70 p-3"
                >
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">Mã ca</label>
                    <input
                      type="text"
                      value={slot.code}
                      onChange={(e) => updateSlot(idx, { code: e.target.value.toUpperCase() })}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono font-bold text-stone-800 focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">Tên hiển thị</label>
                    <input
                      type="text"
                      value={slot.name}
                      onChange={(e) => updateSlot(idx, { name: e.target.value })}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">Từ giờ</label>
                    <input
                      type="time"
                      value={slot.startTime}
                      onChange={(e) => updateSlot(idx, { startTime: e.target.value })}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">Đến giờ</label>
                    <input
                      type="time"
                      value={slot.endTime}
                      onChange={(e) => updateSlot(idx, { endTime: e.target.value })}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2 flex items-center justify-between md:justify-center pt-3 md:pt-0">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={slot.enabled}
                        onChange={(e) => updateSlot(idx, { enabled: e.target.checked })}
                        className="h-4 w-4 accent-amber-700 rounded"
                      />
                      <span className="text-xs font-semibold text-stone-700">
                        {slot.enabled ? 'Mở nhận' : 'Tạm ngưng'}
                      </span>
                    </label>
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeSlot(idx)}
                      disabled={form.serviceSlots.length <= 1}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                      title="Xóa ca"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: ISS-29 Table 6 vs Table 10 Scaling */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="border-b border-stone-100 pb-3.5">
            <h2 className="text-base font-bold text-stone-900">
              3. Quy chuẩn co giãn định lượng &amp; giá Bàn 6 vs Bàn 10 người (ISS-29)
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Lấy bàn 6 người/bàn làm mốc chuẩn 100%. Khi khách chọn bàn 10 người/bàn, hệ thống tự tăng định lượng nguyên liệu và đơn giá theo % bên dưới (trừ món có nhập giá bàn 10 riêng).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="table10-portion-pct" className="block text-xs font-semibold text-stone-700 mb-1">
                % tăng định lượng nguyên liệu bàn 10 (0–200%)
              </label>
              <input
                id="table10-portion-pct"
                type="number"
                min={0}
                max={200}
                step="0.01"
                value={form.table10PortionIncreasePercent ?? 60}
                onChange={(e) =>
                  setForm({
                    ...form,
                    table10PortionIncreasePercent: Math.min(200, Math.max(0, Number(e.target.value) || 0)),
                  })
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-bold text-stone-900 focus:border-amber-600 focus:outline-none tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="table10-price-pct" className="block text-xs font-semibold text-stone-700 mb-1">
                % tăng giá mặc định bàn 10 (0–200%)
              </label>
              <input
                id="table10-price-pct"
                type="number"
                min={0}
                max={200}
                step="0.01"
                value={form.table10PriceIncreasePercent ?? 60}
                onChange={(e) =>
                  setForm({
                    ...form,
                    table10PriceIncreasePercent: Math.min(200, Math.max(0, Number(e.target.value) || 0)),
                  })
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-bold text-stone-900 focus:border-amber-600 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="rounded-xl bg-stone-50 border border-stone-200/80 px-4 py-3 text-xs text-stone-700 flex flex-wrap items-center justify-between gap-2">
            <span>
              Ví dụ quy đổi món chuẩn bàn 6 (<strong>100.000 ₫</strong>, định lượng <strong>1,00 kg</strong>):
            </span>
            <span className="font-bold text-amber-800 tabular-nums">
              Bàn 10 = {(Math.round((100000 * (1 + (form.table10PriceIncreasePercent ?? 60) / 100)) / 1000) * 1000).toLocaleString('vi-VN')} ₫ •{' '}
              {(1 * (1 + (form.table10PortionIncreasePercent ?? 60) / 100)).toFixed(2)} kg nguyên liệu
            </span>
          </div>
        </div>

        {/* Info Note & Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Thay đổi cấu hình chỉ áp dụng cho các đơn đặt tiệc mới; các đơn đã đặt trước đó vẫn giữ nguyên hiệu lực.
            </span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-6 py-2.5 text-xs font-bold shadow-xs disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? 'Đang lưu cấu hình...' : 'Lưu cấu hình'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
