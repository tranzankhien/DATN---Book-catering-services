import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AxiosError, AxiosHeaders } from 'axios';
import { OrderDetailPage } from '@/pages/OrderDetailPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { PaymentResultPage } from '@/pages/PaymentResultPage';
import { orderService } from '@/services/orderService';
import { paymentService } from '@/services/paymentService';
import { bookingSettingsService } from '@/services/bookingSettingsService';
import { menuService } from '@/services/menuService';
import type { OrderDto } from '@/services/types';

const showToastMock = vi.fn();

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 1, fullName: 'Khách Test', email: 'user@banquethub.vn', phone: '0912345678', role: 'ROLE_USER' },
    isAuthenticated: true,
    isLoading: false,
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

vi.mock('@/components/EventLocationField', () => ({
  EventLocationField: () => <div data-testid="event-location-mock" />,
}));

function makeOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: 523,
    orderCode: 'ORD-20261208-0523',
    customerName: 'Nguyễn Văn A',
    customerPhone: '0912345678',
    customerEmail: 'user@banquethub.vn',
    eventDateTime: '2026-12-15T18:00:00+07:00',
    tableCount: 5,
    guestCount: 48,
    eventLocation: 'Sảnh A',
    totalAmount: 5000000,
    orderStatus: 'PENDING_PAYMENT',
    paymentStatus: 'UNPAID',
    paymentExpiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    secondsRemaining: 600,
    items: [
      {
        id: 1,
        dishId: 1,
        dishNameSnapshot: 'Gỏi ngó sen tôm thịt',
        unitPriceSnapshot: 200000,
        quantityPerTable: 1,
        totalQuantity: 5,
        lineTotal: 1000000,
      },
    ],
    statusHistories: [],
    createdAt: '2026-12-08T10:00:00+07:00',
    updatedAt: '2026-12-08T10:00:00+07:00',
    ...overrides,
  };
}

describe('Order, Checkout (R2 30m Picker) & PaymentResult UI Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    showToastMock.mockReset();
    sessionStorage.clear();
  });

  it('OrderDetailPage renders loading -> PENDING_PAYMENT cleanly, keeps cancel enabled on open SePay, and writes dishNameSnapshot on reorder', async () => {
    const order = makeOrder();
    vi.spyOn(orderService, 'getOrderById').mockResolvedValueOnce(order);
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockResolvedValue([]);
    vi.spyOn(paymentService, 'status').mockResolvedValue({
      orderId: 523,
      orderStatus: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID',
      checkoutConfigured: true,
      reservation: null,
      transactions: [
        {
          id: 1,
          orderId: 523,
          transactionReference: 'REF523',
          provider: 'SEPAY',
          amount: 5000000,
          status: 'PENDING',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
          createdAt: new Date().toISOString(),
        },
      ],
      statusHistories: [],
    });

    render(
      <MemoryRouter initialEntries={['/my-orders/523']}>
        <Routes>
          <Route path="/my-orders/:id" element={<OrderDetailPage />} />
          <Route path="/menu-builder" element={<div>Builder Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('ORD-20261208-0523').length).toBeGreaterThan(0);
    });
    expect(screen.getByRole('button', { name: 'Hủy đơn tiệc' })).toBeEnabled();
    await waitFor(() => {
      expect(screen.getByText(/tự động đối soát SePay/i)).toBeInTheDocument();
    });

    // Click Reorder -> writes dishName + custom guestCount (48) into sessionStorage
    fireEvent.click(screen.getByRole('button', { name: /Tái tạo đơn tiệc này/i }));
    const draft = JSON.parse(sessionStorage.getItem('banquethub_builder_draft') || '{}');
    expect(draft.guestCount).toBe(48);
    expect(draft.items[0].dishName).toBe('Gỏi ngó sen tôm thịt');
  });

  it('OrderDetailPage PAID order validates <5 char cancellation reason and submits valid request', async () => {
    const paidOrder = makeOrder({ orderStatus: 'PAID', paymentStatus: 'PAID' });
    let submitted = false;
    vi.spyOn(orderService, 'getOrderById').mockResolvedValue(paidOrder);
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockImplementation(async () =>
      submitted
        ? [
            {
              id: 55,
              orderId: 523,
              orderCode: 'ORD-20261208-0523',
              orderTotalAmount: 5000000,
              customerName: 'Nguyễn Văn A',
              source: 'CUSTOMER',
              status: 'PENDING_REVIEW',
              reason: 'Khách cần dời lịch tiệc sang tháng sau',
              stockResolution: 'NONE',
              refundAmount: 5000000,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              hasStockExportRequests: false,
            },
          ]
        : []
    );
    vi.spyOn(paymentService, 'status').mockResolvedValue({
      orderId: 523,
      orderStatus: 'PAID',
      paymentStatus: 'PAID',
      checkoutConfigured: true,
      reservation: null,
      transactions: [],
      statusHistories: [],
    });
    const submitSpy = vi.spyOn(orderService, 'submitCancellationRequest').mockImplementation(async () => {
      submitted = true;
      return {} as any;
    });

    render(
      <MemoryRouter initialEntries={['/my-orders/523']}>
        <Routes>
          <Route path="/my-orders/:id" element={<OrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    const openModalBtn = await screen.findByRole('button', { name: /Gửi yêu cầu hủy/i });
    fireEvent.click(openModalBtn);

    const textarea = screen.getByPlaceholderText(/Nhập lý do hủy tiệc/i);
    // Out-of-range (< 5 chars)
    fireEvent.change(textarea, { target: { value: 'Ngắn' } });
    fireEvent.submit(textarea.closest('form')!);
    expect(submitSpy).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('ít nhất 5 ký tự'), 'error');

    // Valid reason
    fireEvent.change(textarea, { target: { value: 'Khách cần dời lịch tiệc sang tháng sau' } });
    fireEvent.submit(textarea.closest('form')!);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(523, 'Khách cần dời lịch tiệc sang tháng sau');
    });
    await waitFor(() => {
      expect(screen.getByText(/Đang chờ quản trị viên duyệt/i)).toBeInTheDocument();
    });
  });

  it('OrderDetailPage renders ErrorState cleanly when API returns 404', async () => {
    const headers = new AxiosHeaders();
    vi.spyOn(orderService, 'getOrderById').mockRejectedValueOnce(
      new AxiosError('404', undefined, { headers }, undefined, {
        status: 404,
        statusText: 'Not Found',
        headers,
        config: { headers },
        data: { message: 'Không tìm thấy đơn hàng với ID: 999999' },
      })
    );

    render(
      <MemoryRouter initialEntries={['/my-orders/999999']}>
        <Routes>
          <Route path="/my-orders/:id" element={<OrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Không tìm thấy đơn hàng với ID: 999999/i)).toBeInTheDocument();
    });
  });

  it('CheckoutPage hides capacity counts, removes Morning/Afternoon/Dinner cards, and keeps settings when availability fails', async () => {
    vi.spyOn(bookingSettingsService, 'getPublicBookingSettings').mockResolvedValueOnce({
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 48,
      serviceSlots: [
        { code: 'MORNING', name: 'Ca Sáng', startTime: '07:30', endTime: '10:30', enabled: true },
        { code: 'DINNER', name: 'Ca Tối', startTime: '17:30', endTime: '21:30', enabled: true },
      ],
    });
    vi.spyOn(bookingSettingsService, 'getBookingAvailability').mockRejectedValueOnce(new Error('500'));
    vi.spyOn(menuService, 'getMenuById').mockResolvedValueOnce({
      id: 1,
      name: 'Thực đơn mẫu',
      description: 'Mô tả',
      status: 'ACTIVE',
      items: [
        {
          id: 1,
          dishId: 1,
          dishCode: 'D01',
          dishName: 'Món 1',
          dishPrice: 100000,
          quantityPerTable: 1,
          lineTotalPerTable: 100000,
          displayOrder: 1,
        },
      ],
      totalPricePerTable: 100000,
    } as any);
    vi.spyOn(orderService, 'previewMenu').mockResolvedValueOnce({
      tableCount: 6,
      totalPerTableAmount: 100000,
      totalAmount: 600000,
      canProceed: true,
      validationMessages: [],
      items: [
        {
          dishId: 1,
          dishCode: 'D01',
          dishName: 'Món 1',
          unitPrice: 100000,
          quantityPerTable: 1,
          totalQuantity: 6,
          lineTotal: 600000,
        },
      ],
      ingredientSummaries: [],
    } as any);

    render(
      <MemoryRouter initialEntries={['/checkout?menuId=1']}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText(/48h/i).length).toBeGreaterThan(0);
    });
    expect(screen.getByText(/Không thể tải trạng thái lịch trống theo ngày/i)).toBeInTheDocument();
    expect(screen.queryByText(/Chọn nhanh ca phục vụ/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/đơn trong ngày/i)).not.toBeInTheDocument();
  });

  it('CheckoutPage explains lead-time locked morning hours and enables morning slots when switching to next morning date', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(new Date('2026-12-08T16:50:00+07:00').getTime());

    const fourContiguousSlots = [
      { code: 'MORNING', name: 'Ca Sáng', startTime: '07:30', endTime: '10:30', enabled: true },
      { code: 'LUNCH', name: 'Ca Trưa', startTime: '10:30', endTime: '14:30', enabled: true },
      { code: 'AFTERNOON', name: 'Ca Chiều', startTime: '14:30', endTime: '17:30', enabled: true },
      { code: 'DINNER', name: 'Ca Tối', startTime: '17:30', endTime: '21:30', enabled: true },
    ];

    vi.spyOn(bookingSettingsService, 'getPublicBookingSettings').mockResolvedValueOnce({
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      serviceSlots: fourContiguousSlots,
    });
    vi.spyOn(bookingSettingsService, 'getBookingAvailability').mockImplementation(async (date: string) => ({
      date,
      dateFull: false,
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      slots: fourContiguousSlots.map((s) => ({ ...s, full: false, message: 'Đang mở nhận đặt' })),
    }));
    vi.spyOn(menuService, 'getMenuById').mockResolvedValueOnce({
      id: 7,
      name: 'Thực đơn Yến Tiệc',
      description: 'Mô tả',
      status: 'ACTIVE',
      items: [
        {
          id: 1,
          dishId: 1,
          dishCode: 'D01',
          dishName: 'Món 1',
          dishPrice: 100000,
          quantityPerTable: 1,
          lineTotalPerTable: 100000,
          displayOrder: 1,
        },
      ],
      totalPricePerTable: 100000,
    } as any);
    vi.spyOn(orderService, 'previewMenu').mockResolvedValueOnce({
      tableCount: 6,
      totalPerTableAmount: 100000,
      totalAmount: 600000,
      canProceed: true,
      validationMessages: [],
      items: [
        {
          dishId: 1,
          dishCode: 'D01',
          dishName: 'Món 1',
          unitPrice: 100000,
          quantityPerTable: 1,
          totalQuantity: 6,
          lineTotal: 600000,
        },
      ],
      ingredientSummaries: [],
    } as any);

    render(
      <MemoryRouter initialEntries={['/checkout?menuId=7']}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
        </Routes>
      </MemoryRouter>
    );

    // On 2026-12-09 (at 16:50 on 2026-12-08), morning options are visible with clear 24h reason and helper button
    const switchMorningBtn = await screen.findByRole('button', { name: /Chọn sáng 10\/12\/2026/i });
    expect(screen.getAllByText(/09\/12\/2026/i).length).toBeGreaterThan(0);

    const triggerBefore = screen.getByRole('button', { name: 'Giờ đón khách' });
    fireEvent.click(triggerBefore);
    const dialogBefore = screen.getByRole('dialog', { name: /Giờ đón khách/i });
    const hourColBefore = within(dialogBefore).getByLabelText('Cột giờ');
    const opt08Before = within(hourColBefore).getByRole('button', { name: '08' });
    expect(opt08Before).toBeDisabled();
    expect(opt08Before).toHaveAttribute('title', expect.stringContaining('Chưa đủ 24h đặt trước'));
    expect(within(dialogBefore).getByText(/Chưa đủ 24h đặt trước/i)).toBeInTheDocument();

    // Click shortcut to switch to 10/12/2026 morning -> morning hours 07, 08, 09 become enabled & selectable in 5-min steps
    fireEvent.mouseDown(switchMorningBtn);
    fireEvent.click(switchMorningBtn);

    await waitFor(() => {
      expect(triggerBefore).toHaveTextContent('07:30');
    });

    fireEvent.click(triggerBefore);
    const dialogAfter = screen.getByRole('dialog', { name: /Giờ đón khách/i });
    const hourColAfter = within(dialogAfter).getByLabelText('Cột giờ');
    const minuteColAfter = within(dialogAfter).getByLabelText('Cột phút');
    expect(within(hourColAfter).getByRole('button', { name: '07' })).toBeEnabled();
    expect(within(hourColAfter).getByRole('button', { name: '08' })).toBeEnabled();
    expect(within(hourColAfter).getByRole('button', { name: '09' })).toBeEnabled();

    fireEvent.click(within(hourColAfter).getByRole('button', { name: '09' }));
    fireEvent.click(within(minuteColAfter).getByRole('button', { name: '35' }));
    expect(triggerBefore).toHaveTextContent('09:35');
  });

  it('PaymentResultPage blocks malformed/injected reference query and handles 404 non-existent reference cleanly', async () => {
    const headers = new AxiosHeaders();
    const refSpy = vi.spyOn(paymentService, 'reference').mockRejectedValueOnce(
      new AxiosError('404', undefined, { headers }, undefined, {
        status: 404,
        statusText: 'Not Found',
        headers,
        config: { headers },
        data: { message: 'Không tìm thấy giao dịch.' },
      })
    );

    // Case A: Malicious/invalid query parameter rejected client-side without calling backend
    const { unmount } = render(
      <MemoryRouter initialEntries={["/payment/result?reference=1'%20OR%201=1"]}>
        <Routes>
          <Route path="/payment/result" element={<PaymentResultPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Thiếu mã tham chiếu giao dịch hợp lệ')).toBeInTheDocument();
    expect(refSpy).not.toHaveBeenCalled();
    unmount();

    // Case B: Well-formed reference returning 404 stops polling and displays error message
    render(
      <MemoryRouter initialEntries={['/payment/result?reference=INVALID999']}>
        <Routes>
          <Route path="/payment/result" element={<PaymentResultPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Không tìm thấy giao dịch.')).toBeInTheDocument();
    });
    expect(refSpy).toHaveBeenCalledTimes(1);
  });

  it('CheckoutPage defaults setup time 2h earlier, supports quick presets, validates >= 30m rule, and displays setup time on OrderDetailPage', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(new Date('2026-12-08T10:00:00+07:00').getTime());

    const slots = [
      { code: 'MORNING', name: 'Ca Sáng', startTime: '07:30', endTime: '10:30', enabled: true },
      { code: 'LUNCH', name: 'Ca Trưa', startTime: '10:30', endTime: '14:30', enabled: true },
      { code: 'AFTERNOON', name: 'Ca Chiều', startTime: '14:30', endTime: '17:30', enabled: true },
      { code: 'DINNER', name: 'Ca Tối', startTime: '17:30', endTime: '21:30', enabled: true },
    ];

    vi.spyOn(bookingSettingsService, 'getPublicBookingSettings').mockResolvedValueOnce({
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      serviceSlots: slots,
    });
    vi.spyOn(bookingSettingsService, 'getBookingAvailability').mockImplementation(async (date: string) => ({
      date,
      dateFull: false,
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      slots: slots.map((s) => ({ ...s, full: false, message: 'Đang mở nhận đặt' })),
    }));
    vi.spyOn(menuService, 'getMenuById').mockResolvedValueOnce({
      id: 7,
      name: 'Thực đơn Yến Tiệc',
      description: 'Mô tả',
      status: 'ACTIVE',
      items: [
        {
          id: 1,
          dishId: 1,
          dishCode: 'D01',
          dishName: 'Món 1',
          dishPrice: 100000,
          quantityPerTable: 1,
          lineTotalPerTable: 100000,
          displayOrder: 1,
        },
      ],
      totalPricePerTable: 100000,
    } as any);
    vi.spyOn(orderService, 'previewMenu').mockResolvedValueOnce({
      tableCount: 6,
      totalPerTableAmount: 100000,
      totalAmount: 600000,
      canProceed: true,
      validationMessages: [],
      items: [
        {
          dishId: 1,
          dishCode: 'D01',
          dishName: 'Món 1',
          unitPrice: 100000,
          quantityPerTable: 1,
          totalQuantity: 6,
          lineTotal: 600000,
        },
      ],
      ingredientSummaries: [],
    } as any);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/checkout?menuId=7']}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
        </Routes>
      </MemoryRouter>
    );

    const setupTimeTrigger = await screen.findByRole('button', { name: 'Giờ vào setup' });
    const setupDateInput = screen.getByLabelText('Ngày vào setup') as HTMLInputElement;

    // Default event is 2026-12-09 18:00 -> default setup is 2026-12-09 16:00 (2h before)
    await waitFor(() => {
      expect(setupDateInput.value).toBe('2026-12-09');
      expect(setupTimeTrigger).toHaveTextContent('16:00');
    });

    // Quick preset Trước 1.5h -> 16:30
    fireEvent.click(screen.getByRole('button', { name: 'Trước 1.5h' }));
    expect(setupTimeTrigger).toHaveTextContent('16:30');

    // Wheel picker disables setup < 30m before 18:00 (e.g. 17:35..17:55 and 18+)
    fireEvent.click(setupTimeTrigger);
    const setupDialog = screen.getByRole('dialog', { name: /Giờ vào setup/i });
    const setupHourCol = within(setupDialog).getByLabelText('Cột giờ');
    const setupMinCol = within(setupDialog).getByLabelText('Cột phút');
    expect(within(setupHourCol).getByRole('button', { name: '18' })).toBeDisabled();
    fireEvent.click(within(setupHourCol).getByRole('button', { name: '17' }));
    expect(within(setupMinCol).getByRole('button', { name: '45' })).toBeDisabled();
    fireEvent.click(within(setupMinCol).getByRole('button', { name: '25' }));
    expect(setupTimeTrigger).toHaveTextContent('17:25');

    // If customer later moves eventTime earlier (e.g. 17:30) while CUSTOM setup is 17:25 (< 30m), error triggers & disables submit
    const eventTimeTrigger = screen.getByRole('button', { name: 'Giờ đón khách' });
    fireEvent.click(eventTimeTrigger);
    const eventDialog = screen.getByRole('dialog', { name: /Giờ đón khách/i });
    fireEvent.click(within(within(eventDialog).getByLabelText('Cột giờ')).getByRole('button', { name: '17' }));
    fireEvent.click(within(within(eventDialog).getByLabelText('Cột phút')).getByRole('button', { name: '30' }));
    expect(screen.getByText(/Giờ vào setup phải sớm hơn giờ đón khách tối thiểu 30 phút/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Xác nhận đặt tiệc/i })).toBeDisabled();

    // Cross-day setup (2026-12-08 21:00) is valid since > now (2026-12-08 10:00) and before event
    fireEvent.change(setupDateInput, { target: { value: '2026-12-08' } });
    fireEvent.click(setupTimeTrigger);
    const crossDayDialog = screen.getByRole('dialog', { name: /Giờ vào setup/i });
    fireEvent.click(within(within(crossDayDialog).getByLabelText('Cột giờ')).getByRole('button', { name: '21' }));
    fireEvent.click(within(within(crossDayDialog).getByLabelText('Cột phút')).getByRole('button', { name: '00' }));
    expect(screen.getByText(/qua ngày trước/i)).toBeInTheDocument();
    unmount();

    // OrderDetailPage displays Giờ vào setup
    const orderWithSetup = makeOrder({
      eventDateTime: '2026-12-15T18:00:00+07:00',
      setupDateTime: '2026-12-15T16:00:00+07:00',
    });
    vi.spyOn(orderService, 'getOrderById').mockResolvedValueOnce(orderWithSetup);
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockResolvedValueOnce([]);
    vi.spyOn(paymentService, 'status').mockResolvedValueOnce({
      orderId: 523,
      orderStatus: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID',
      checkoutConfigured: true,
      reservation: null,
      transactions: [],
      statusHistories: [],
    });

    render(
      <MemoryRouter initialEntries={['/my-orders/523']}>
        <Routes>
          <Route path="/my-orders/:id" element={<OrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Giờ vào setup:/i)).toBeInTheDocument();
    });
  });
});
