import { EventLocationField, type MapPoint } from '../components/EventLocationField';
import { TimeWheelPicker } from '../components/TimeWheelPicker';
import React, { useCallback, useEffect, useState, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  User,
  UserCheck,
  Phone,
  Mail,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Lock,
  ArrowLeft,
  ShieldCheck,
  CreditCard,
  ShoppingBag,
  Info,
  RotateCw,
  Loader2,
  Ticket,
  Tag,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { menuService } from '../services/menuService';
import { catalogService } from '../services/catalogService';
import { orderService } from '../services/orderService';
import { voucherService } from '../services/voucherService';
import { bookingSettingsService } from '../services/bookingSettingsService';
import { savedMenuService } from '../services/savedMenuService';
import type {
  CreateOrderItemPayload,
  CreateOrderPayload,
  OrderPreviewResponseDto,
  PublicBookingAvailabilityResponse,
  PublicBookingSettingsDto,
  VoucherValidationResponse,
  CustomerVoucherDto,
} from '../services/types';
import { formatVnd, formatQuantity } from '../hooks/useFormatters';
import { LoadingState, ErrorState } from '../components/StatusStates';
import { extractErrorMessage } from '../services/apiClient';

const STORAGE_KEY = 'banquethub_builder_draft';
const IDEMPOTENCY_STORAGE_KEY = 'banquethub_checkout_idempotency';

const addDaysIsoDate = (isoDate: string, days: number): string => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const utc = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  const yyyy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utc.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const formatShortDateVn = (isoDate: string): string => {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
};

const formatFullDateVn = (isoDate: string): string => {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const dt = new Date(`${isoDate}T00:00:00+07:00`);
  if (isNaN(dt.getTime())) return formatShortDateVn(isoDate);
  const weekday = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
  }).format(dt);
  return `${weekday}, ${formatShortDateVn(isoDate)}`;
};

const toVnDateAndTime = (epochMs: number): { date: string; time: string } => {
  const vnWallClock = new Date(epochMs + 7 * 60 * 60 * 1000);
  const yyyy = vnWallClock.getUTCFullYear();
  const mm = String(vnWallClock.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(vnWallClock.getUTCDate()).padStart(2, '0');
  const hh = String(vnWallClock.getUTCHours()).padStart(2, '0');
  const min = String(vnWallClock.getUTCMinutes()).padStart(2, '0');
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` };
};

const shiftVnDateTime = (
  dateStr: string,
  timeStr: string,
  deltaMinutes: number
): { date: string; time: string } => {
  const baseMs = Date.parse(`${dateStr}T${timeStr}:00+07:00`);
  if (Number.isNaN(baseMs)) {
    return { date: dateStr, time: timeStr };
  }
  return toVnDateAndTime(baseMs + deltaMinutes * 60 * 1000);
};

const SETUP_PRESET_OPTIONS: Array<{ minutes: 60 | 90 | 120 | 180; label: string }> = [
  { minutes: 60, label: 'Trước 1h' },
  { minutes: 90, label: 'Trước 1.5h' },
  { minutes: 120, label: 'Trước 2h' },
  { minutes: 180, label: 'Trước 3h' },
];

const getOrGenerateIdempotencyKey = (currentPayloadSignature: string): string => {
  try {
    const savedStr = sessionStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
    if (savedStr) {
      const saved = JSON.parse(savedStr);
      if (saved.signature === currentPayloadSignature && saved.key) {
        return saved.key;
      }
    }
  } catch (e) {
    // ignore
  }
  const newKey = crypto.randomUUID();
  try {
    sessionStorage.setItem(
      IDEMPOTENCY_STORAGE_KEY,
      JSON.stringify({ signature: currentPayloadSignature, key: newKey })
    );
  } catch (e) {
    // ignore
  }
  return newKey;
};

export const CheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const menuIdParam = searchParams.get('menuId');
  const savedMenuIdParam = searchParams.get('savedMenuId');
  const tablesParam = searchParams.get('tables');
  const guestsParam = searchParams.get('guests');
  const guestsPerTableParam = searchParams.get('guestsPerTable');
  const locationParam = searchParams.get('location');
  const dateParam = searchParams.get('date');
  const timeParam = searchParams.get('time');

  // Form Fields
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [contactName, setContactName] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [sameAsCustomer, setSameAsCustomer] = useState<boolean>(true);
  const [eventDate, setEventDate] = useState<string>(() =>
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : ''
  );
  const [eventTime, setEventTime] = useState<string>(() =>
    timeParam && /^\d{2}:\d{2}$/.test(timeParam) ? timeParam : '18:00'
  );
  const [setupOffsetMinutes, setSetupOffsetMinutes] = useState<60 | 90 | 120 | 180 | 'CUSTOM'>(120);
  const [setupDate, setSetupDate] = useState<string>('');
  const [setupTime, setSetupTime] = useState<string>('16:00');
  const [guestsPerTable, setGuestsPerTable] = useState<6 | 10>(() => {
    if (guestsPerTableParam === '10') return 10;
    if (guestsPerTableParam === '6') return 6;
    if (!menuIdParam && !savedMenuIdParam) {
      try {
        const saved = sessionStorage.getItem('banquethub_builder_draft');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.guestsPerTable === 10) return 10;
        }
      } catch {}
    }
    return 6;
  });
  const [tableCount, setTableCount] = useState<number>(
    tablesParam ? Math.max(1, parseInt(tablesParam) || 1) : 6
  );
  const [guestCount, setGuestCount] = useState<number>(() => {
    if (guestsParam) {
      const g = parseInt(guestsParam, 10);
      if (!isNaN(g) && g > 0) return g;
    }
    // Only read from sessionStorage builder draft if this is NOT a predefined sample menu order
    if (!menuIdParam && !savedMenuIdParam) {
      try {
        const saved = sessionStorage.getItem('banquethub_builder_draft');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.guestCount && parsed.guestCount > 0) {
            return parsed.guestCount;
          }
        }
      } catch {}
    }
    const gpt = guestsPerTableParam === '10' ? 10 : 6;
    return tablesParam ? Math.max(1, parseInt(tablesParam) || 1) * gpt : 6 * gpt;
  });
  const [eventLocation, setEventLocation] = useState<string>(() =>
    locationParam ? locationParam.slice(0, 255) : ''
  );
  const [eventPoint, setEventPoint] = useState<MapPoint>();
  const [note, setNote] = useState<string>('');
  const [menuId, setMenuId] = useState<number | undefined>(
    menuIdParam ? Number(menuIdParam) : undefined
  );
  const [voucherModalOpen, setVoucherModalOpen] = useState<boolean>(false);
  const [availableVouchers, setAvailableVouchers] = useState<CustomerVoucherDto[]>([]);
  const [loadingAvailableVouchers, setLoadingAvailableVouchers] = useState<boolean>(false);
  const [items, setItems] = useState<CreateOrderItemPayload[]>([]);

  // Stable Idempotency Key across retries of the same booking form
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());
  const userChangedDateRef = useRef<boolean>(
    Boolean(dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam))
  );

  // Minimum booking date (today onwards - prevents booking in the past)
  const todayStr = useMemo(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  // Preview & Submit State
  const [preview, setPreview] = useState<OrderPreviewResponseDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const previewSeqRef = useRef<number>(0);

  // Voucher State (Strictly manual code entry, no presets list)
  const [voucherInput, setVoucherInput] = useState<string>('');
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherValidationResponse | null>(null);
  const [voucherLoading, setVoucherLoading] = useState<boolean>(false);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  // Phase 8 / R2: Public Booking Settings (background) & Date Availability
  const [publicSettings, setPublicSettings] = useState<PublicBookingSettingsDto | null>(null);
  const [availability, setAvailability] = useState<PublicBookingAvailabilityResponse | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState<boolean>(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [savedMenuNotice, setSavedMenuNotice] = useState<string | null>(null);

  const minLeadTimeHours = publicSettings?.minLeadTimeHours ?? availability?.minLeadTimeHours ?? 24;
  const maxAdvanceBookingDays = publicSettings?.maxAdvanceBookingDays ?? availability?.maxAdvanceBookingDays ?? 90;
  const effectiveServiceHoursEnabled =
    publicSettings?.serviceHoursEnabled ?? availability?.serviceHoursEnabled ?? true;
  const effectiveServiceStartTime =
    publicSettings?.serviceStartTime ?? availability?.serviceStartTime ?? '07:30';
  const effectiveServiceEndTime =
    publicSettings?.serviceEndTime ?? availability?.serviceEndTime ?? '21:30';

  const minBookableDateStr = useMemo(() => {
    const minLeadMs = Date.now() + minLeadTimeHours * 60 * 60 * 1000;
    const minDt = new Date(minLeadMs);
    const baseDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(minDt);
    const endLimit = effectiveServiceHoursEnabled ? effectiveServiceEndTime : '23:30';
    const latestOnBaseDay = new Date(`${baseDate}T${endLimit}:00+07:00`);
    if (!isNaN(latestOnBaseDay.getTime()) && latestOnBaseDay.getTime() < minLeadMs) {
      return addDaysIsoDate(baseDate, 1);
    }
    return baseDate;
  }, [minLeadTimeHours, effectiveServiceHoursEnabled, effectiveServiceEndTime]);

  const maxBookableDateStr = useMemo(() => {
    const maxDt = new Date(Date.now() + maxAdvanceBookingDays * 24 * 60 * 60 * 1000);
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(maxDt);
  }, [maxAdvanceBookingDays]);

  const firstMorningBookableDateStr = useMemo(() => {
    const minLeadMs = Date.now() + minLeadTimeHours * 60 * 60 * 1000;
    const startLimit = effectiveServiceHoursEnabled ? effectiveServiceStartTime : '07:30';
    const morningStartOnMinDate = new Date(`${minBookableDateStr}T${startLimit}:00+07:00`);
    if (!isNaN(morningStartOnMinDate.getTime()) && morningStartOnMinDate.getTime() < minLeadMs) {
      return addDaysIsoDate(minBookableDateStr, 1);
    }
    return minBookableDateStr;
  }, [minBookableDateStr, minLeadTimeHours, effectiveServiceHoursEnabled, effectiveServiceStartTime]);

  const evaluateEventTime = useCallback(
    (
      t: string
    ): {
      disabled: boolean;
      reasonType?: 'LEAD_TIME' | 'FULL' | 'CLOSED' | 'OUT_OF_HOURS';
      reason?: string;
    } => {
      const startLimit = effectiveServiceHoursEnabled ? effectiveServiceStartTime : '00:00';
      const endLimit = effectiveServiceHoursEnabled ? effectiveServiceEndTime : '23:55';
      if (t < startLimit || t > endLimit) {
        return {
          disabled: true,
          reasonType: 'OUT_OF_HOURS',
          reason: `Ngoài khung giờ phục vụ (${startLimit}–${endLimit})`,
        };
      }

      const slots =
        availability?.slots ||
        publicSettings?.serviceSlots.map((s) => ({ ...s, full: false })) ||
        [];
      if (slots.length > 0) {
        const matched = slots.find(
          (s) =>
            t >= s.startTime &&
            (t < s.endTime || (t === s.endTime && s.endTime === effectiveServiceEndTime))
        );
        if (effectiveServiceHoursEnabled && (!matched || !matched.enabled)) {
          return {
            disabled: true,
            reasonType: 'CLOSED',
            reason: 'Tạm ngưng nhận đặt',
          };
        }
        if (matched && !matched.enabled) {
          return {
            disabled: true,
            reasonType: 'CLOSED',
            reason: 'Tạm ngưng nhận đặt',
          };
        }
        if (matched && matched.full) {
          return {
            disabled: true,
            reasonType: 'FULL',
            reason: 'Đã kín lịch',
          };
        }
      }

      if (eventDate) {
        const minLeadMs = Date.now() + minLeadTimeHours * 60 * 60 * 1000;
        const dt = new Date(`${eventDate}T${t}:00+07:00`);
        if (!isNaN(dt.getTime()) && dt.getTime() < minLeadMs) {
          return {
            disabled: true,
            reasonType: 'LEAD_TIME',
            reason: `Chưa đủ ${minLeadTimeHours}h đặt trước`,
          };
        }
      }

      return { disabled: false };
    },
    [
      availability,
      publicSettings,
      eventDate,
      minLeadTimeHours,
      effectiveServiceHoursEnabled,
      effectiveServiceStartTime,
      effectiveServiceEndTime,
    ]
  );

  const evaluateSetupTime = useCallback(
    (t: string): { disabled: boolean; reason?: string } => {
      if (!eventDate || !setupDate) return { disabled: false };
      const setupMs = Date.parse(`${setupDate}T${t}:00+07:00`);
      const eventMs = Date.parse(`${eventDate}T${eventTime || '18:00'}:00+07:00`);
      if (Number.isNaN(setupMs) || Number.isNaN(eventMs)) return { disabled: false };
      if (setupMs <= Date.now()) {
        return { disabled: true, reason: 'Thời điểm đã qua' };
      }
      if (eventMs - setupMs < 30 * 60 * 1000) {
        return { disabled: true, reason: 'Phải sớm hơn giờ đón khách tối thiểu 30 phút' };
      }
      return { disabled: false };
    },
    [eventDate, eventTime, setupDate]
  );

  const timeSlotItems = useMemo(() => {
    const itemsList: Array<{
      time: string;
      disabled: boolean;
      reasonType?: 'LEAD_TIME' | 'FULL' | 'CLOSED' | 'OUT_OF_HOURS';
      reasonLabel?: string;
    }> = [];
    const startLimit = effectiveServiceHoursEnabled ? effectiveServiceStartTime : '00:00';
    const endLimit = effectiveServiceHoursEnabled ? effectiveServiceEndTime : '23:30';

    for (let h = 0; h < 24; h++) {
      for (const m of [0, 30]) {
        const hh = String(h).padStart(2, '0');
        const mm = String(m).padStart(2, '0');
        const t = `${hh}:${mm}`;
        if (t < startLimit || t > endLimit) continue;
        const evalRes = evaluateEventTime(t);
        itemsList.push({
          time: t,
          disabled: evalRes.disabled,
          reasonType: evalRes.reasonType,
          reasonLabel: evalRes.reason,
        });
      }
    }
    return itemsList;
  }, [evaluateEventTime, effectiveServiceHoursEnabled, effectiveServiceStartTime, effectiveServiceEndTime]);

  const eventMinHour = useMemo(() => {
    if (!effectiveServiceHoursEnabled) return 0;
    const h = parseInt(effectiveServiceStartTime.split(':')[0] || '7', 10);
    return Number.isNaN(h) ? 7 : h;
  }, [effectiveServiceHoursEnabled, effectiveServiceStartTime]);

  const eventMaxHour = useMemo(() => {
    if (!effectiveServiceHoursEnabled) return 23;
    const h = parseInt(effectiveServiceEndTime.split(':')[0] || '21', 10);
    return Number.isNaN(h) ? 21 : h;
  }, [effectiveServiceHoursEnabled, effectiveServiceEndTime]);

  const timeSlotOptions = useMemo(
    () => timeSlotItems.filter((item) => !item.disabled).map((item) => item.time),
    [timeSlotItems]
  );

  const hasLeadTimeLockedMorningSlots = useMemo(
    () =>
      Boolean(
        eventDate &&
          !availability?.dateFull &&
          timeSlotItems.some((item) => item.time < '12:00' && item.reasonType === 'LEAD_TIME')
      ),
    [eventDate, availability?.dateFull, timeSlotItems]
  );

  const unavailableSlotNotice = useMemo(() => {
    if (!availability) return null;
    if (availability.dateFull) {
      return `Ngày ${formatShortDateVn(availability.date)} đã kín lịch. Vui lòng chọn ngày tổ chức khác.`;
    }
    const unavailable = availability.slots.filter((s) => !s.enabled || s.full);
    if (unavailable.length > 0) {
      return 'Một số khung giờ trong ngày đã kín lịch hoặc tạm ngưng nhận đặt nên đã được khóa chọn.';
    }
    return null;
  }, [availability]);

  const selectedTimeSlotIssue = useMemo(() => {
    if (eventDate && eventTime) {
      const chosenDt = new Date(`${eventDate}T${eventTime}:00+07:00`);
      const minLeadDt = new Date(Date.now() + minLeadTimeHours * 60 * 60 * 1000);
      const maxAdvDt = new Date(Date.now() + maxAdvanceBookingDays * 24 * 60 * 60 * 1000);
      if (!isNaN(chosenDt.getTime()) && chosenDt < minLeadDt) {
        return `Thời gian tổ chức tiệc phải cách hiện tại tối thiểu ${minLeadTimeHours} giờ để nhà hàng chuẩn bị chu đáo.`;
      }
      if (!isNaN(chosenDt.getTime()) && chosenDt > maxAdvDt) {
        return `Thời gian tổ chức tiệc không được vượt quá ${maxAdvanceBookingDays} ngày kể từ hiện tại.`;
      }
    }
    if (availability?.dateFull) {
      return `Ngày ${availability.date} đã kín lịch nhận đặt tiệc. Vui lòng chọn ngày khác.`;
    }
    if (effectiveServiceHoursEnabled && eventTime) {
      if (eventTime < effectiveServiceStartTime || eventTime > effectiveServiceEndTime) {
        return `Giờ đón khách (${eventTime}) nằm ngoài khung giờ phục vụ (${effectiveServiceStartTime} – ${effectiveServiceEndTime}).`;
      }
    }
    const slots = availability?.slots || publicSettings?.serviceSlots.map((s) => ({ ...s, full: false })) || [];
    if (eventTime && slots.length > 0) {
      const matched = slots.find((s) => {
        const inSlot =
          eventTime >= s.startTime &&
          (eventTime < s.endTime || (eventTime === s.endTime && s.endTime === effectiveServiceEndTime));
        return inSlot;
      });
      if (effectiveServiceHoursEnabled && (!matched || !matched.enabled)) {
        return `Khung giờ ${eventTime} hiện không khả dụng.`;
      }
      if (matched && (!matched.enabled || matched.full)) {
        return `Khung giờ ${eventTime} đã kín lịch hoặc tạm ngưng. Vui lòng chọn khung giờ khác.`;
      }
    }
    return null;
  }, [
    availability,
    publicSettings,
    eventDate,
    eventTime,
    minLeadTimeHours,
    effectiveServiceHoursEnabled,
    effectiveServiceStartTime,
    effectiveServiceEndTime,
  ]);

  const guestCountIssue = useMemo(() => {
    const numGuests = Number(guestCount);
    const minGuests = guestsPerTable === 10 ? tableCount * 8 : tableCount * 4;
    const maxGuests = guestsPerTable === 10 ? tableCount * 12 : tableCount * 7;
    if (!numGuests || numGuests < minGuests || numGuests > maxGuests) {
      return `Quy chuẩn cho ${tableCount} bàn (bàn ${guestsPerTable} người) là từ ${minGuests} đến ${maxGuests} khách.`;
    }
    return null;
  }, [guestCount, tableCount, guestsPerTable]);

  const setupTimeIssue = useMemo(() => {
    if (!eventDate) return null;
    if (!setupDate || !setupTime) {
      return 'Vui lòng chọn đầy đủ ngày và giờ vào setup.';
    }
    const setupMs = Date.parse(`${setupDate}T${setupTime}:00+07:00`);
    const eventMs = Date.parse(`${eventDate}T${eventTime || '18:00'}:00+07:00`);
    if (Number.isNaN(setupMs) || Number.isNaN(eventMs)) {
      return 'Thời gian vào setup không hợp lệ.';
    }
    if (setupMs <= Date.now()) {
      return 'Giờ vào setup phải là thời điểm trong tương lai.';
    }
    if (eventMs - setupMs < 30 * 60 * 1000) {
      return 'Giờ vào setup phải sớm hơn giờ đón khách tối thiểu 30 phút.';
    }
    return null;
  }, [eventDate, eventTime, setupDate, setupTime]);

  const setupDurationSummary = useMemo(() => {
    if (!eventDate || !setupDate || !setupTime || setupTimeIssue) return null;
    const setupMs = Date.parse(`${setupDate}T${setupTime}:00+07:00`);
    const eventMs = Date.parse(`${eventDate}T${eventTime || '18:00'}:00+07:00`);
    if (Number.isNaN(setupMs) || Number.isNaN(eventMs)) return null;
    const diffMins = Math.round((eventMs - setupMs) / 60000);
    const hrs = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    const diffText =
      hrs > 0 && mins > 0
        ? `${hrs} giờ ${mins} phút`
        : hrs > 0
        ? `${hrs} giờ`
        : `${mins} phút`;
    const crossDayNote = setupDate < eventDate ? ' (qua ngày trước)' : '';
    return `Setup lúc ${setupTime} ngày ${formatShortDateVn(setupDate)} — sớm hơn giờ đón khách ${diffText}${crossDayNote}.`;
  }, [eventDate, eventTime, setupDate, setupTime, setupTimeIssue]);

  // Preview chỉ được coi là hợp lệ khi thành công, khớp chính xác số bàn hiện tại và không có lỗi
  const isPreviewSynchronized = Boolean(
    preview &&
    preview.tableCount === tableCount &&
    !previewLoading &&
    !previewError
  );

  const canSubmit = Boolean(
    !submitting &&
    !voucherLoading &&
    isPreviewSynchronized &&
    preview?.canProceed &&
    !selectedTimeSlotIssue &&
    !setupTimeIssue &&
    !guestCountIssue
  );

  const subtotalAmount = preview?.totalAmount || 0;
  const discountAmount = appliedVoucher?.discountAmount || 0;
  const finalTotalAmount = appliedVoucher
    ? (appliedVoucher.finalAmount ?? Math.max(1000, subtotalAmount - discountAmount))
    : subtotalAmount;

  // Auto-fill user information if logged in
  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.fullName || '');
      if (!customerEmail) setCustomerEmail(user.email || '');
      if (!customerPhone && user.phone) setCustomerPhone(user.phone);
    }
  }, [user]);

  // Initialize and keep default eventDate synced with minBookableDateStr unless user explicitly picked a date
  useEffect(() => {
    if (!eventDate || (!userChangedDateRef.current && eventDate < minBookableDateStr)) {
      setEventDate(minBookableDateStr);
    }
  }, [minBookableDateStr, eventDate]);

  // Fetch public booking settings once on mount (fallback baseline if availability fails)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const settings = await bookingSettingsService.getPublicBookingSettings();
        if (active) setPublicSettings(settings);
      } catch {
        // Keep safe defaults
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Fetch daily & slot booking availability whenever eventDate changes
  useEffect(() => {
    if (!eventDate) return;
    let active = true;
    (async () => {
      try {
        setAvailabilityLoading(true);
        setAvailabilityError(null);
        const res = await bookingSettingsService.getBookingAvailability(eventDate);
        if (active) setAvailability(res);
      } catch {
        if (active) {
          setAvailability(null);
          setAvailabilityError('Không thể tải trạng thái lịch trống theo ngày. Hệ thống vẫn giữ khung giờ và quy định đặt trước mặc định.');
        }
      } finally {
        if (active) setAvailabilityLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [eventDate]);

  useEffect(() => {
    if (timeSlotOptions.length > 0 && (!eventTime || evaluateEventTime(eventTime).disabled)) {
      setEventTime(timeSlotOptions.includes('18:00') ? '18:00' : timeSlotOptions[0]);
    }
  }, [timeSlotOptions, eventTime, evaluateEventTime]);

  // Keep setupDate & setupTime synchronized when a preset offset is active, clamping to valid future boundary
  useEffect(() => {
    if (!eventDate || setupOffsetMinutes === 'CUSTOM') return;
    const targetTime = eventTime || '18:00';
    const eventMs = Date.parse(`${eventDate}T${targetTime}:00+07:00`);
    if (Number.isNaN(eventMs)) return;

    const minFutureMs = Date.now() + 60 * 1000;
    const latestValidMs = eventMs - 30 * 60 * 1000;
    let candidateMs = eventMs - setupOffsetMinutes * 60 * 1000;

    if (candidateMs <= Date.now() && latestValidMs > Date.now()) {
      candidateMs = Math.min(minFutureMs, latestValidMs);
    }

    const next =
      candidateMs !== eventMs - setupOffsetMinutes * 60 * 1000
        ? toVnDateAndTime(candidateMs)
        : shiftVnDateTime(eventDate, targetTime, -setupOffsetMinutes);

    setSetupDate(next.date);
    setSetupTime(next.time);
  }, [eventDate, eventTime, setupOffsetMinutes]);

  // Load items from menu or sessionStorage
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);

        if (savedMenuIdParam) {
          const savedMenu = await savedMenuService.getSavedMenu(Number(savedMenuIdParam));
          if (!mounted) return;
          const activeItems: CreateOrderItemPayload[] = savedMenu.items
            .filter((it) => it.available && it.dishStatus === 'ACTIVE')
            .map((it) => ({
              dishId: it.dishId,
              quantityPerTable: it.quantityPerTable,
            }));
          if (activeItems.length === 0) {
            setError('Thực đơn đã lưu này hiện không còn món nào đang phục vụ. Vui lòng chọn món khác.');
            return;
          }
          const resolvedGpt: 6 | 10 =
            guestsPerTableParam === '10'
              ? 10
              : guestsPerTableParam === '6'
              ? 6
              : savedMenu.defaultGuestsPerTable === 10
              ? 10
              : 6;
          const initialTables = tablesParam
            ? Math.max(1, parseInt(tablesParam) || 1)
            : savedMenu.defaultTableCount || tableCount;
          const initialGuests = guestsParam
            ? Math.max(1, parseInt(guestsParam) || resolvedGpt)
            : savedMenu.defaultGuestCount || initialTables * resolvedGpt;
          setGuestsPerTable(resolvedGpt);
          setTableCount(initialTables);
          setGuestCount(initialGuests);
          setItems(activeItems);
          if (savedMenu.hasHiddenDishes) {
            setSavedMenuNotice(
              `Một số món trong "${savedMenu.name}" hiện đang tạm ngừng phục vụ nên đã được tự động loại khỏi đơn đặt tiệc.`
            );
          } else {
            setSavedMenuNotice(`Đang đặt tiệc từ thực đơn đã lưu: "${savedMenu.name}".`);
          }
          const prev = await orderService.previewOrder({
            tableCount: initialTables,
            guestsPerTable: resolvedGpt,
            items: activeItems,
          });
          if (mounted) setPreview(prev);
          return;
        }

        if (menuIdParam) {
          const menu = await menuService.getMenuById(Number(menuIdParam));
          if (!mounted) return;
          setMenuId(menu.id);
          const menuItems: CreateOrderItemPayload[] = menu.items.map((it) => ({
            dishId: it.dishId,
            quantityPerTable: it.quantityPerTable,
          }));
          setItems(menuItems);

          // Get preview
          const prev = await orderService.previewMenu(menu.id, tableCount, guestsPerTable);
          if (mounted) {
            setPreview(prev);
            if (prev.items && prev.items.length > 0) {
              setItems(
                prev.items.map((it) => ({
                  dishId: it.dishId,
                  quantityPerTable: it.quantityPerTable,
                }))
              );
            }
          }
          return;
        }

        // Otherwise load from draft
        const saved = sessionStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.items && parsed.items.length > 0) {
            setItems(parsed.items);
            const draftTables = !tablesParam && parsed.tableCount ? parsed.tableCount : tableCount;
            const draftGpt: 6 | 10 =
              guestsPerTableParam === '10'
                ? 10
                : guestsPerTableParam === '6'
                ? 6
                : parsed.guestsPerTable === 10
                ? 10
                : 6;
            if (parsed.tableCount && !tablesParam) {
              setTableCount(parsed.tableCount);
            }
            setGuestsPerTable(draftGpt);
            const prev = await orderService.previewOrder({
              tableCount: draftTables,
              guestsPerTable: draftGpt,
              items: parsed.items,
            });
            if (mounted) setPreview(prev);
            return;
          }
        }

        // If no menu and no draft
        if (mounted) {
          setError('Chưa có thông tin thực đơn đặt tiệc. Vui lòng chọn món hoặc thực đơn mẫu trước.');
        }
      } catch (err) {
        if (mounted) setError(extractErrorMessage(err));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [menuIdParam, savedMenuIdParam]);

  const handleTableCountChange = async (newCount: number, retry = false, overrideGpt?: 6 | 10) => {
    const validCount = Math.max(1, newCount);
    const activeGpt = overrideGpt ?? guestsPerTable;
    setTableCount(validCount);
    if (!retry) setGuestCount(validCount * activeGpt);
    // Đánh dấu xem trước cũ không còn hợp lệ ngay khi thay đổi số bàn
    setPreview(null);
    setPreviewError(null);
    const seq = ++previewSeqRef.current;
    try {
      setPreviewLoading(true);
      setError(null);
      let prev: OrderPreviewResponseDto;
      if (menuId) {
        prev = await orderService.previewMenu(menuId, validCount, activeGpt);
      } else {
        prev = await orderService.previewOrder({
          tableCount: validCount,
          guestsPerTable: activeGpt,
          items,
        });
      }
      if (seq === previewSeqRef.current) {
        setPreview(prev);
        if (prev.items && prev.items.length > 0) {
          setItems(
            prev.items.map((it) => ({
              dishId: it.dishId,
              quantityPerTable: it.quantityPerTable,
            }))
          );
        }
        // Tự động kiểm tra lại điều kiện voucher đồng bộ khi thay đổi số lượng bàn / loại bàn / tổng tiền
        if (appliedVoucher && appliedVoucher.voucherCode) {
          try {
            setVoucherLoading(true);
            const recheck = await voucherService.applyVoucher(appliedVoucher.voucherCode, prev.totalAmount);
            if (seq === previewSeqRef.current) {
              if (recheck.valid) {
                setAppliedVoucher(recheck);
              } else {
                setAppliedVoucher(null);
                setVoucherError(`Mã ${appliedVoucher.voucherCode} đã tự động gỡ: ${recheck.message}`);
              }
            }
          } catch {
            if (seq === previewSeqRef.current) {
              setAppliedVoucher(null);
            }
          } finally {
            if (seq === previewSeqRef.current) {
              setVoucherLoading(false);
            }
          }
        }
      }
    } catch (err) {
      if (seq === previewSeqRef.current) {
        setPreviewError(extractErrorMessage(err));
      }
    } finally {
      if (seq === previewSeqRef.current) {
        setPreviewLoading(false);
      }
    }
  };

  const openVoucherModal = async () => {
    setVoucherModalOpen(true);
    try {
      setLoadingAvailableVouchers(true);
      const list = await voucherService.getAvailableVouchers(preview?.totalAmount);
      setAvailableVouchers(list || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tải danh sách mã ưu đãi'), 'error');
    } finally {
      setLoadingAvailableVouchers(false);
    }
  };

  const handleApplyVoucher = async (codeOverride?: string) => {
    const code = (codeOverride ?? voucherInput).trim().toUpperCase();
    if (!code) {
      setVoucherError('Vui lòng nhập mã voucher.');
      return;
    }
    if (codeOverride) {
      setVoucherInput(code);
    }
    if (!preview || !preview.totalAmount) {
      setVoucherError('Vui lòng đợi hệ thống tải xong báo giá trước khi áp dụng voucher.');
      return;
    }
    try {
      setVoucherLoading(true);
      setVoucherError(null);
      const res = await voucherService.applyVoucher(code, preview.totalAmount);
      if (res.valid) {
        setAppliedVoucher(res);
        setVoucherModalOpen(false);
        showToast(`Đã áp dụng mã ${res.voucherCode}: Giảm ${formatVnd(res.discountAmount)}`, 'success');
      } else {
        setAppliedVoucher(null);
        setVoucherError(res.message || 'Mã voucher không hợp lệ.');
        showToast(res.message || 'Mã voucher không hợp lệ.', 'error');
      }
    } catch (err) {
      const msg = extractErrorMessage(err);
      setAppliedVoucher(null);
      setVoucherError(msg);
      showToast(msg, 'error');
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherError(null);
    showToast('Đã gỡ bỏ mã voucher.', 'info');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      showToast('Vui lòng nhập họ và tên người đặt', 'error');
      return;
    }
    if (!customerPhone.trim() || !/^(0|\+84)[0-9]{9,10}$/.test(customerPhone.trim())) {
      showToast('Vui lòng nhập số điện thoại hợp lệ (10 số)', 'error');
      return;
    }
    if (!customerEmail.trim()) {
      showToast('Vui lòng nhập địa chỉ email', 'error');
      return;
    }
    if (!eventDate) {
      showToast('Vui lòng chọn ngày tổ chức tiệc', 'error');
      return;
    }
    if (selectedTimeSlotIssue) {
      showToast(selectedTimeSlotIssue, 'error');
      return;
    }
    if (setupTimeIssue) {
      showToast(setupTimeIssue, 'error');
      return;
    }
    const minHours = availability?.minLeadTimeHours ?? 24;
    const chosenDateTime = new Date(`${eventDate}T${eventTime || '18:00'}:00+07:00`);
    const minLeadTime = new Date(Date.now() + minHours * 60 * 60 * 1000);
    if (chosenDateTime < minLeadTime) {
      showToast(`Thời gian tổ chức tiệc phải cách thời điểm hiện tại tối thiểu ${minHours} giờ để nhà hàng chuẩn bị chu đáo.`, 'error');
      return;
    }
    if (!eventLocation.trim()) {
      showToast('Vui lòng nhập địa điểm tổ chức tiệc', 'error');
      return;
    }
    if (!guestCount || Number(guestCount) <= 0) {
      showToast('Vui lòng nhập số lượng khách dự kiến hợp lệ (từ 1 người)', 'error');
      return;
    }
    const numGuests = Number(guestCount);
    const minGuests = guestsPerTable === 10 ? tableCount * 8 : tableCount * 4;
    const maxGuests = guestsPerTable === 10 ? tableCount * 12 : tableCount * 7;
    if (numGuests < minGuests || numGuests > maxGuests) {
      showToast(`Số lượng khách (${numGuests} khách) không phù hợp với quy mô ${tableCount} bàn (bàn ${guestsPerTable} người: ${minGuests}–${maxGuests} khách).`, 'error');
      return;
    }
    if (previewLoading) {
      showToast('Hệ thống đang kiểm tra tồn kho và tính lại giá, vui lòng đợi trong giây lát...', 'info');
      return;
    }
    if (previewError) {
      showToast(`Không thể đặt tiệc do lỗi tính giá xem trước: ${previewError}. Vui lòng thử lại.`, 'error');
      return;
    }
    if (!preview || preview.tableCount !== tableCount) {
      showToast('Thông tin xem trước chưa được đồng bộ với số bàn hiện tại. Vui lòng bấm Thử lại tính giá.', 'error');
      return;
    }
    if (!preview.canProceed) {
      showToast('Nguyên liệu trong kho không đủ để đáp ứng quy mô tiệc này', 'error');
      return;
    }

    const finalContactName = sameAsCustomer ? customerName.trim() : contactName.trim();
    const finalContactPhone = sameAsCustomer ? customerPhone.trim() : contactPhone.trim();

    if (!finalContactName) {
      showToast('Vui lòng nhập họ và tên người liên hệ đón tiếp tại sự kiện', 'error');
      return;
    }
    if (!finalContactPhone || !/^(0|\+84)[0-9]{9,10}$/.test(finalContactPhone)) {
      showToast('Vui lòng nhập số điện thoại người liên hệ tại sự kiện hợp lệ (10 số)', 'error');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      // Đảm bảo xem trước (preview) và tạo đơn (createOrder) đồng bộ 100% cùng danh sách món ăn
      const currentItems: CreateOrderItemPayload[] =
        preview?.items && preview.items.length > 0
          ? preview.items.map((it) => ({
              dishId: it.dishId,
              quantityPerTable: it.quantityPerTable,
            }))
          : items;

      const eventDateTimeIso = `${eventDate}T${eventTime || '18:00'}:00+07:00`;
      const setupDateTimeIso = setupDate && setupTime ? `${setupDate}T${setupTime}:00+07:00` : undefined;
      const normalizedPayload = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim().toLowerCase(),
        contactName: finalContactName,
        contactPhone: finalContactPhone,
        eventDateTime: eventDateTimeIso,
        setupDateTime: setupDateTimeIso,
        tableCount,
        guestCount: Number(guestCount),
        guestsPerTable,
        eventLocation: eventLocation.trim(),
        eventLatitude: eventPoint ? Number(eventPoint.lat.toFixed(6)) : undefined,
        eventLongitude: eventPoint ? Number(eventPoint.lon.toFixed(6)) : undefined,
        note: note.trim() || undefined,
        menuId,
        voucherCode: appliedVoucher ? appliedVoucher.voucherCode : undefined,
        items: currentItems
          .map((it) => ({ dishId: it.dishId, quantityPerTable: it.quantityPerTable }))
          .sort((a, b) => a.dishId - b.dishId),
      };

      const signature = JSON.stringify(normalizedPayload);
      const effectiveKey = getOrGenerateIdempotencyKey(signature);

      const payload: CreateOrderPayload = {
        ...normalizedPayload,
        guestCount: Number(guestCount),
        eventLocation: eventLocation.trim(),
        idempotencyKey: effectiveKey,
        expectedTotalAmount: finalTotalAmount,
        voucherCode: appliedVoucher ? appliedVoucher.voucherCode : undefined,
      };

      const createdOrder = await orderService.createOrder(payload, effectiveKey);

      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
      showToast('Đặt tiệc thành công! Xem thời hạn giữ kho ở trang xác nhận.', 'success');
      navigate(`/orders/confirmation/${createdOrder.id}`);
    } catch (err) {
      const errMsg = extractErrorMessage(err);
      setError(errMsg);
      showToast(errMsg, 'error');
      // If price changed or drifted, refresh quote immediately so user can see and confirm with latest price
      if (errMsg.toLowerCase().includes('giá') || errMsg.toLowerCase().includes('thay đổi')) {
        sessionStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
        handleTableCountChange(tableCount, true);
        setError('Báo giá món ăn đã có cập nhật từ nhà hàng. Bảng tính đã được tự động làm mới, quý khách vui lòng kiểm tra lại tổng tiền bên dưới và nhấn Xác nhận đặt tiệc.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <LoadingState label="Đang khởi tạo thông tin hợp đồng tiệc..." />
      </div>
    );
  }

  if (error && !preview) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 space-y-4">
        <ErrorState message={error} />
        <div className="text-center flex justify-center gap-3">
          <Link
            to="/menus"
            className="rounded-xl bg-amber-700 hover:bg-amber-800 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors"
          >
            Xem thực đơn mẫu
          </Link>
          <Link
            to="/menu-builder"
            className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors shadow-xs"
          >
            Tự phối món
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 space-y-5 animate-fade-up-1">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 font-medium">
        <Link to="/" className="hover:text-stone-900 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <Link to="/menu-builder" className="hover:text-stone-900 transition-colors">
          Phối thực đơn
        </Link>
        <span>/</span>
        <span className="font-semibold text-stone-900">Xác nhận đặt tiệc</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Xác nhận thông tin & Đặt tiệc
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            Vui lòng kiểm tra lại thông tin liên hệ và lịch tổ chức. Hệ thống sẽ khóa giữ nguyên liệu tối đa 15 phút.
          </p>
        </div>

        <Link
          to="/menu-builder"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 shadow-xs transition-colors shrink-0 self-start sm:self-auto"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại chỉnh sửa thực đơn</span>
        </Link>
      </div>

      {/* Main Form & Summary Grid */}
      <form onSubmit={handleSubmitOrder}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: FORM FIELDS (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Customer Details Card */}
            <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                <User className="h-4 w-4 text-amber-700" />
                <h3 className="font-bold text-base text-stone-900 tracking-tight">
                  Thông tin người đặt tiệc
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-stone-700">
                    Họ và tên <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nguyễn Văn A"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-stone-700">
                    Số điện thoại <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="0912345678"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-700">
                  Địa chỉ email liên hệ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="khachhang@banquethub.vn"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                />
                <p className="text-[11px] text-stone-400">
                  Thông báo mã đơn và biên nhận đặt tiệc sẽ được gửi về hộp thư này.
                </p>
              </div>
            </div>

            {/* On-site Event Contact Card */}
            <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-amber-700" />
                  <h3 className="font-bold text-base text-stone-900 tracking-tight">
                    Người liên hệ tại sự kiện <span className="text-rose-500">*</span>
                  </h3>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={sameAsCustomer}
                    onChange={(e) => {
                      setSameAsCustomer(e.target.checked);
                      if (e.target.checked) {
                        setContactName(customerName);
                        setContactPhone(customerPhone);
                      }
                    }}
                    className="rounded border-stone-300 text-amber-600 focus:ring-amber-500 h-4 w-4"
                  />
                  <span>Giống thông tin người đặt tiệc</span>
                </label>
              </div>

              <p className="text-xs text-stone-500">
                Nhân sự BanquetHub và đội bếp trưởng tại sảnh sẽ trực tiếp liên hệ số này để điều phối setup bàn ghế và giờ lên món.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-stone-700">
                    Họ và tên người đón tiếp tại sảnh <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    readOnly={sameAsCustomer}
                    placeholder="Ví dụ: Chú rể / Đại diện gia đình / Quản lý"
                    value={sameAsCustomer ? customerName : contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 transition-colors shadow-xs ${
                      sameAsCustomer
                        ? 'border-stone-200 bg-stone-100/80 text-stone-600 cursor-not-allowed'
                        : 'border-stone-300 bg-stone-50/50 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-stone-700">
                    Số điện thoại người liên hệ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    readOnly={sameAsCustomer}
                    placeholder="0987654321"
                    value={sameAsCustomer ? customerPhone : contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 transition-colors shadow-xs ${
                      sameAsCustomer
                        ? 'border-stone-200 bg-stone-100/80 text-stone-600 cursor-not-allowed'
                        : 'border-stone-300 bg-stone-50/50 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Event Time & Scale Card */}
            <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-amber-700" />
                  <h3 className="font-bold text-base text-stone-900 tracking-tight">
                    Thời gian & Quy mô buổi tiệc
                  </h3>
                </div>
                {availabilityLoading ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border bg-stone-50 text-stone-600 border-stone-200">
                    Đang kiểm tra lịch...
                  </span>
                ) : availability?.dateFull ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border bg-rose-50 text-rose-800 border-rose-200">
                    Ngày này đã kín lịch
                  </span>
                ) : availability ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border bg-emerald-50 text-emerald-800 border-emerald-200">
                    Đang mở nhận đặt
                  </span>
                ) : null}
              </div>

              {availabilityError && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{availabilityError}</span>
                </div>
              )}

              {unavailableSlotNotice && !availability?.dateFull && (
                <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                  <Info className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" />
                  <span>{unavailableSlotNotice}</span>
                </div>
              )}

              {hasLeadTimeLockedMorningSlots && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Các khung giờ buổi sáng ngày <strong>{formatShortDateVn(eventDate)}</strong> chưa đủ thời gian đặt trước tối thiểu <strong>{minLeadTimeHours}h</strong>. Để đặt tiệc buổi sáng, quý khách vui lòng chọn từ ngày <strong>{formatShortDateVn(firstMorningBookableDateStr)}</strong>.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      userChangedDateRef.current = true;
                      setEventDate(firstMorningBookableDateStr);
                      setEventTime(effectiveServiceHoursEnabled ? effectiveServiceStartTime : '08:00');
                    }}
                    className="shrink-0 rounded-lg bg-amber-700 hover:bg-amber-800 px-3 py-1.5 text-[11px] font-semibold text-white shadow-2xs transition-colors cursor-pointer self-start sm:self-center"
                  >
                    Chọn sáng {formatShortDateVn(firstMorningBookableDateStr)}
                  </button>
                </div>
              )}

              {savedMenuNotice && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{savedMenuNotice}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-stone-700">
                    Ngày diễn ra tiệc <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    min={minBookableDateStr || todayStr}
                    max={maxBookableDateStr}
                    value={eventDate}
                    onChange={(e) => {
                      userChangedDateRef.current = true;
                      setEventDate(e.target.value);
                    }}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                  />
                  {eventDate && (
                    <p className="text-[11px] text-stone-500">
                      Ngày tổ chức: <strong className="text-stone-700">{formatFullDateVn(eventDate)}</strong>
                    </p>
                  )}
                </div>

                <TimeWheelPicker
                  label="Giờ đón khách"
                  required
                  ariaLabel="Giờ đón khách"
                  value={!availability?.dateFull && timeSlotOptions.length > 0 ? eventTime : ''}
                  onChange={(t) => setEventTime(t)}
                  minHour={eventMinHour}
                  maxHour={eventMaxHour}
                  minuteStep={5}
                  disabled={Boolean(availability?.dateFull || timeSlotOptions.length === 0)}
                  placeholder="Không có khung giờ khả dụng"
                  isTimeDisabled={evaluateEventTime}
                  helperText={
                    <>
                      {effectiveServiceHoursEnabled && (
                        <>
                          Giờ phục vụ: <strong>{effectiveServiceStartTime} – {effectiveServiceEndTime}</strong> •{' '}
                        </>
                      )}
                      Đặt trước tối thiểu <strong>{minLeadTimeHours}h</strong>
                    </>
                  }
                />
              </div>

              {selectedTimeSlotIssue && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{selectedTimeSlotIssue}</span>
                </div>
              )}

              {/* Setup Entry Time */}
              <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-800">
                      Giờ vào setup <span className="text-rose-500">*</span>
                    </label>
                    <p className="text-[11px] text-stone-500">
                      Mặc định sớm hơn giờ đón khách 2 giờ. Cho phép tối thiểu trước 30 phút (hỗ trợ ngày trước nếu tiệc sáng sớm).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {SETUP_PRESET_OPTIONS.map((opt) => {
                    const active = setupOffsetMinutes === opt.minutes;
                    return (
                      <button
                        key={opt.minutes}
                        type="button"
                        onClick={() => setSetupOffsetMinutes(opt.minutes)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-700 text-white border-amber-700 shadow-2xs'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-amber-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSetupOffsetMinutes('CUSTOM')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      setupOffsetMinutes === 'CUSTOM'
                        ? 'bg-amber-700 text-white border-amber-700 shadow-2xs'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-amber-300'
                    }`}
                  >
                    Tùy chỉnh giờ
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-stone-700">
                      Ngày vào setup
                    </label>
                    <input
                      type="date"
                      required
                      aria-label="Ngày vào setup"
                      min={todayStr}
                      max={eventDate || maxBookableDateStr}
                      value={setupDate}
                      onChange={(e) => {
                        setSetupOffsetMinutes('CUSTOM');
                        setSetupDate(e.target.value);
                      }}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                    />
                  </div>
                  <TimeWheelPicker
                    label="Giờ vào setup (HH:mm)"
                    ariaLabel="Giờ vào setup"
                    value={setupTime}
                    onChange={(t) => {
                      setSetupOffsetMinutes('CUSTOM');
                      setSetupTime(t);
                    }}
                    minHour={0}
                    maxHour={23}
                    minuteStep={5}
                    isTimeDisabled={evaluateSetupTime}
                  />
                </div>

                {setupDurationSummary && !setupTimeIssue && (
                  <p className="text-[11px] font-medium text-emerald-800 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{setupDurationSummary}</span>
                  </p>
                )}

                {setupTimeIssue && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-800">
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{setupTimeIssue}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Loại bàn tiệc <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {([6, 10] as const).map((sizeOption) => {
                    const selected = guestsPerTable === sizeOption;
                    const portionPct = publicSettings?.table10PortionIncreasePercent ?? 60;
                    return (
                      <button
                        key={sizeOption}
                        type="button"
                        onClick={() => {
                          setGuestsPerTable(sizeOption);
                          void handleTableCountChange(tableCount, false, sizeOption);
                        }}
                        className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                          selected
                            ? 'border-amber-700 bg-amber-50/70 ring-1 ring-amber-700'
                            : 'border-stone-200 bg-white hover:border-amber-300'
                        }`}
                      >
                        <div className="font-bold text-xs sm:text-sm text-stone-900">
                          Bàn {sizeOption} người/bàn
                        </div>
                        <div className="text-[11px] text-stone-600 mt-0.5">
                          {sizeOption === 6
                            ? 'Mốc chuẩn 100% định lượng (nhận 4–7 khách/bàn)'
                            : `Tăng +${portionPct}% định lượng (nhận 8–12 khách/bàn)`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-stone-700">
                    Số lượng bàn tiệc <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="number"
                      min="1"
                      max="500"
                      value={tableCount}
                      onChange={(e) => handleTableCountChange(parseInt(e.target.value) || 1)}
                      className="w-24 rounded-xl border border-stone-300 bg-white py-2.5 text-center font-bold text-base text-stone-900 focus:border-amber-600 focus:outline-none shadow-xs tabular-nums"
                    />
                    <span className="text-xs text-stone-500">
                      Bàn {guestsPerTable} (~<strong className="text-stone-800 tabular-nums">{tableCount * guestsPerTable}</strong> khách)
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-stone-700">
                    Số lượng khách dự kiến <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={guestsPerTable === 10 ? tableCount * 8 : tableCount * 4}
                    max={guestsPerTable === 10 ? tableCount * 12 : tableCount * 7}
                    required
                    placeholder={`Ví dụ: ${tableCount * guestsPerTable}`}
                    value={guestCount}
                    onChange={(e) => setGuestCount(parseInt(e.target.value) || 1)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 focus:bg-white focus:outline-none transition-colors shadow-xs tabular-nums ${
                      guestCountIssue
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
                        : 'border-stone-300 bg-stone-50/50 focus:border-amber-600 focus:ring-1 focus:ring-amber-600'
                    }`}
                  />
                  {guestCountIssue && (
                    <p className="text-[11px] font-medium text-rose-700">{guestCountIssue}</p>
                  )}
                </div>
              </div>

              {/* Full Width Venue Address & Expansive OpenLayers Interactive Map */}
              <div className="pt-1">
                <EventLocationField
                  value={eventLocation}
                  point={eventPoint}
                  onChange={(address, point) => {
                    setEventLocation(address);
                    setEventPoint(point);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-700">
                  Ghi chú hoặc yêu cầu đặc biệt
                </label>
                <textarea
                  rows={3}
                  placeholder="Ví dụ: Bàn tiệc cần vị trí view sân vườn, bổ sung 2 ghế trẻ em..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none transition-colors shadow-xs"
                />
              </div>
            </div>

            {/* Payment Notice */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-amber-950 space-y-2">
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-amber-900">
                <CreditCard className="h-4 w-4 text-amber-700" />
                <span>Phương thức thanh toán trực tuyến</span>
              </div>
              <p className="text-xs leading-relaxed text-amber-800">
                Sau khi xác nhận đặt tiệc, quý khách có 15 phút để quét mã chuyển khoản qua cổng SePay và hoàn tất thanh toán giữ chỗ thực đơn.
              </p>
            </div>
          </div>

          {/* RIGHT: ORDER SUMMARY (5 Cols) */}
          <div className="lg:col-span-5 sticky top-24 space-y-5">
            <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-amber-700" />
                  <h3 className="font-bold text-base text-stone-900 tracking-tight">
                    Tóm tắt đơn đặt tiệc
                  </h3>
                </div>
                {isPreviewSynchronized && preview && (
                  <span className="text-xs font-semibold text-stone-500 tabular-nums">
                    {preview.tableCount} bàn
                  </span>
                )}
              </div>

              {/* Preview Loading State */}
              {previewLoading && (
                <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-5 text-center space-y-2">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto text-amber-700" />
                  <div className="text-xs font-semibold text-amber-900">
                    Đang tính lại giá và kiểm tra tồn kho cho {tableCount} bàn...
                  </div>
                  <div className="text-[11px] text-amber-700">Vui lòng đợi trong giây lát</div>
                </div>
              )}

              {/* Preview Error Alert & Retry */}
              {previewError && !previewLoading && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs space-y-3">
                  <div className="font-bold flex items-center gap-1.5 text-rose-900">
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>Lỗi tính giá xem trước ({tableCount} bàn):</span>
                  </div>
                  <div className="text-rose-700 text-[11px] leading-relaxed">
                    {previewError}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTableCountChange(tableCount, true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold text-xs cursor-pointer transition-colors shadow-xs"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Thử lại tính giá</span>
                  </button>
                </div>
              )}

              {/* Items Breakdown */}
              {isPreviewSynchronized && preview && (
                <div className="space-y-2">
                  <div className="flex justify-between text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                    <span>Món ăn mỗi bàn</span>
                    <span>Thành tiền</span>
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-stone-100 rounded-xl bg-stone-50 p-3 border border-stone-100 scrollbar-thin">
                    {preview.items.map((it) => (
                      <div key={it.dishId} className="py-2 flex items-center justify-between text-xs">
                        <div className="min-w-0 flex-1 pr-2">
                          <span className="font-bold text-stone-900 truncate block">
                            {it.dishName}
                          </span>
                          <span className="text-[11px] text-stone-500">
                            {formatVnd(it.unitPrice)} x {it.quantityPerTable} phần/bàn
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-stone-900">
                            {formatVnd(it.lineTotal)}
                          </div>
                          <div className="text-[10px] text-stone-400 tabular-nums">
                            Tổng {it.totalQuantity} phần
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stock Warning Alert */}
              {isPreviewSynchronized && preview && !preview.canProceed && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-rose-900">
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>Kho không đủ nguyên liệu:</span>
                  </div>
                  {preview.validationMessages.map((msg, idx) => (
                    <div key={idx} className="pl-5 text-rose-700 text-[11px]">
                      • {msg}
                    </div>
                  ))}
                </div>
              )}

              {/* Order Submission Error / Price Drift Alert */}
              {error && preview && (
                <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-900 space-y-2">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Lưu ý đơn hàng / báo giá:</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-800">{error}</p>
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
                      handleTableCountChange(tableCount, true);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold text-xs cursor-pointer transition-colors shadow-2xs"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Tải lại báo giá mới nhất</span>
                  </button>
                </div>
              )}

              {/* Voucher Code Manual Input Section */}
              {isPreviewSynchronized && preview && (
                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-stone-900 flex items-center gap-1.5">
                      <Ticket className="h-4 w-4 text-amber-700" />
                      <span>Mã ưu đãi / Voucher</span>
                    </span>
                    <div className="flex items-center gap-2">
                      {!appliedVoucher && (
                        <button
                          type="button"
                          onClick={openVoucherModal}
                          className="text-[11px] font-bold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                        >
                          Chọn mã ưu đãi
                        </button>
                      )}
                      {appliedVoucher && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          Đã áp dụng
                        </span>
                      )}
                    </div>
                  </div>

                  {appliedVoucher ? (
                    <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 border border-emerald-200 p-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-emerald-900 tracking-wider">
                            {appliedVoucher.voucherCode}
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700">
                            (-{formatVnd(appliedVoucher.discountAmount)})
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-700">
                          {appliedVoucher.voucherName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveVoucher}
                        className="rounded-lg p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Gỡ mã giảm giá"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={voucherInput}
                            onChange={(e) => {
                              setVoucherInput(e.target.value.toUpperCase());
                              if (voucherError) setVoucherError(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleApplyVoucher();
                              }
                            }}
                            placeholder="Nhập mã voucher (vd: TIECXUAN2026)"
                            className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2 text-xs uppercase font-semibold text-stone-900 placeholder:normal-case placeholder:font-normal placeholder:text-stone-400 focus:border-amber-600 focus:bg-white focus:outline-none transition-colors"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={voucherLoading || !voucherInput.trim()}
                          onClick={() => handleApplyVoucher()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                        >
                          {voucherLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Tag className="h-3.5 w-3.5" />
                          )}
                          <span>Áp dụng</span>
                        </button>
                      </div>
                      {voucherError && (
                        <p className="text-[11px] text-rose-600 font-medium">
                          {voucherError}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Price Calculation Box */}
              {isPreviewSynchronized && preview && (
                <div className="rounded-xl bg-stone-50 p-4 border border-stone-100 space-y-2.5 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Đơn giá 01 bàn:</span>
                    <span className="font-semibold text-stone-900">{formatVnd(preview.pricePerTable)}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Số lượng bàn:</span>
                    <span className="font-semibold text-stone-900">{preview.tableCount} bàn</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Tạm tính đơn tiệc:</span>
                    <span className="font-semibold text-stone-900">{formatVnd(subtotalAmount)}</span>
                  </div>

                  {/* Voucher Discount Row */}
                  {appliedVoucher && (
                    <div className="flex justify-between items-center text-emerald-700 bg-emerald-50/80 px-2.5 py-1.5 rounded-lg border border-emerald-200/70 font-medium">
                      <span className="flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5" />
                        <span>Giảm giá voucher ({appliedVoucher.voucherCode}):</span>
                      </span>
                      <span className="font-bold tabular-nums">-{formatVnd(discountAmount)}</span>
                    </div>
                  )}

                  <div className="border-t border-stone-200 pt-3 flex justify-between items-baseline text-sm font-bold text-stone-900">
                    <span>Tổng thanh toán (100%):</span>
                    <span className="text-xl font-bold text-amber-900 tabular-nums">
                      {formatVnd(finalTotalAmount)}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 leading-tight">
                    * Đơn hàng thanh toán 100% qua Napas 24/7 QR để kích hoạt lệnh giữ chỗ kho nguyên liệu trong 15 phút. Không phát sinh đặt cọc.
                  </p>
                </div>
              )}

              {/* Confirm Button */}
              <button
                type="submit"
                disabled={!canSubmit}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold py-3.5 shadow-xs transition-[color,background-color,border-color,box-shadow] ${
                  !canSubmit
                    ? 'bg-stone-300 text-stone-500 cursor-not-allowed shadow-none'
                    : 'bg-amber-700 hover:bg-amber-800 text-white cursor-pointer shadow-sm'
                }`}
              >
                <Lock className="h-4 w-4" />
                <span>
                  {submitting
                    ? 'Đang tạo đơn & giữ kho...'
                    : previewLoading
                    ? 'Đang kiểm tra tồn kho...'
                    : previewError
                    ? 'Xem trước lỗi - Vui lòng thử lại'
                    : preview && !preview.canProceed
                    ? 'Kho không đủ nguyên liệu'
                    : !isPreviewSynchronized
                    ? 'Đang cập nhật xem trước...'
                    : 'Xác nhận đặt tiệc'}
                </span>
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-stone-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Bảo mật thông tin & Khóa giữ chỗ kho 15 phút</span>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Voucher Selector Modal */}
      {voucherModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/60 backdrop-blur-[2px] p-4"
            onClick={() => setVoucherModalOpen(false)}
          >
            <div
              className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-lg max-h-[82vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                    <Ticket className="h-4 w-4 text-amber-700" />
                    <span>Chọn mã ưu đãi BanquetHub</span>
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Đơn tiệc hiện tại: <strong className="text-stone-800">{formatVnd(subtotalAmount)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setVoucherModalOpen(false)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto overscroll-contain space-y-3 flex-1">
              {loadingAvailableVouchers ? (
                <div className="py-12 flex flex-col items-center justify-center text-stone-500">
                  <Loader2 className="h-6 w-6 animate-spin text-amber-700 mb-2" />
                  <span className="text-xs">Đang tải các mã ưu đãi khả dụng...</span>
                </div>
              ) : availableVouchers.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-500">
                  Hiện chưa có mã ưu đãi nào đang hoạt động.
                </div>
              ) : (
                availableVouchers.map((v) => (
                  <div
                    key={v.id}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                      v.usable
                        ? 'border-amber-200 bg-amber-50/30'
                        : 'border-stone-200 bg-stone-50/70 opacity-75'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                          {v.code}
                        </span>
                        <span className="text-xs font-bold text-stone-900 truncate">{v.name}</span>
                      </div>
                      <p className="text-[11px] text-stone-600">
                        {v.discountType === 'PERCENTAGE'
                          ? `Giảm ${v.discountValue}%${v.maxDiscountAmount ? ` (tối đa ${formatVnd(v.maxDiscountAmount)})` : ''}`
                          : `Giảm trực tiếp ${formatVnd(v.discountValue)}`}
                        {v.minOrderAmount > 0 ? ` • Đơn tối thiểu ${formatVnd(v.minOrderAmount)}` : ''}
                      </p>
                      {v.usable ? (
                        <p className="text-[11px] font-semibold text-emerald-700">
                          Dự kiến giảm: -{formatVnd(v.estimatedDiscount)}
                        </p>
                      ) : (
                        <p className="text-[11px] font-medium text-rose-600">
                          {v.ineligibleReason || 'Chưa đủ điều kiện áp dụng'}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!v.usable || voucherLoading}
                      onClick={() => handleApplyVoucher(v.code)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                        v.usable
                          ? 'bg-amber-700 hover:bg-amber-800 text-white cursor-pointer'
                          : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      Áp dụng
                    </button>
                  </div>
                ))
              )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
