import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TimeWheelPicker } from '@/components/TimeWheelPicker';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { BookingConfirmationPage } from '@/pages/BookingConfirmationPage';
import { PaymentResultPage } from '@/pages/PaymentResultPage';
import { EmployeeOrderDetailPage } from '@/pages/employee/EmployeeOrderDetailPage';
import { AdminOrderDetailPage } from '@/pages/admin/AdminOrderDetailPage';
import { bookingSettingsService } from '@/services/bookingSettingsService';
import { menuService } from '@/services/menuService';
import { orderService } from '@/services/orderService';
import { paymentService } from '@/services/paymentService';
import type { OrderDto } from '@/services/types';

const showToastMock = vi.fn();

let mockRole: 'ROLE_USER' | 'ROLE_EMPLOYEE' | 'ROLE_ADMIN' = 'ROLE_USER';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      fullName: 'Nguyễn Minh Khách',
      email: 'user@banquethub.vn',
      phone: '0912345678',
      role: mockRole,
    },
    isAuthenticated: true,
    isLoading: false,
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

vi.mock('@/components/EventLocationField', () => ({
  EventLocationField: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (val: string) => void;
  }) => (
    <input
      aria-label="Địa điểm tổ chức"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

function makeConcreteOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: 777,
    orderCode: 'ORD-20261220-0777',
    customerName: 'Trần Gia Bảo',
    customerPhone: '0909888777',
    customerEmail: 'giabao@company.vn',
    contactName: 'Lê Thùy Linh',
    contactPhone: '0911222333',
    eventDateTime: '2026-12-20T19:15:00+07:00',
    setupDateTime: '2026-12-20T16:15:00+07:00',
    tableCount: 5,
    guestCount: 52,
    guestsPerTable: 10,
    portionScalePercent: 60,
    priceScalePercent: 60,
    eventLocation: 'Trung tâm Hội nghị Diamond Palace, Quận 1',
    menuNameSnapshot: 'Thực đơn Yến Tiệc Vàng',
    subtotalAmount: 8000000,
    discountAmount: 500000,
    totalAmount: 7500000,
    orderStatus: 'PAID',
    paymentStatus: 'PAID',
    items: [
      {
        id: 11,
        dishId: 1,
        dishNameSnapshot: 'Gỏi Ngó Sen Tôm Thịt Hoàng Gia',
        unitPriceSnapshot: 1600000,
        quantityPerTable: 1,
        totalQuantity: 5,
        lineTotal: 8000000,
      },
    ],
    statusHistories: [],
    createdAt: '2026-12-13T10:00:00+07:00',
    updatedAt: '2026-12-13T10:05:00+07:00',
    ...overrides,
  };
}

describe('Concrete TimeWheelPicker & Setup Entry Time UI Scenarios', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    showToastMock.mockReset();
    sessionStorage.clear();
    mockRole = 'ROLE_USER';
  });

  it('TimeWheelPicker opens 2-column wheel, auto-snaps invalid minute on boundary hour, closes on minute pick / Escape / outside mousedown', () => {
    const onChange = vi.fn();
    render(
      <div>
        <div data-testid="outside-area">Ngoài popup</div>
        <TimeWheelPicker
          label="Giờ đón khách"
          value="18:00"
          onChange={onChange}
          minHour={7}
          maxHour={21}
          minuteStep={5}
          isTimeDisabled={(hhmm) => {
            if (hhmm < '07:30' || hhmm > '21:30') {
              return { disabled: true, reason: 'Ngoài khung giờ phục vụ (07:30–21:30)' };
            }
            if (hhmm.startsWith('08:')) {
              return { disabled: true, reason: 'Đã kín lịch' };
            }
            return { disabled: false };
          }}
        />
      </div>
    );

    const trigger = screen.getByRole('button', { name: 'Giờ đón khách' });
    expect(trigger).toHaveTextContent('18:00');

    // Open popup
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: /Giờ đón khách/i });
    const hourCol = within(dialog).getByLabelText('Cột giờ');
    const minCol = within(dialog).getByLabelText('Cột phút');

    // Full-hour 08 is disabled with reason "Đã kín lịch"
    const btn08 = within(hourCol).getByRole('button', { name: '08' });
    expect(btn08).toBeDisabled();
    expect(btn08).toHaveAttribute('title', 'Đã kín lịch');

    // Clicking boundary hour 07 (when curMinute=00 is invalid because service starts at 07:30) snaps to 07:30
    fireEvent.click(within(hourCol).getByRole('button', { name: '07' }));
    expect(onChange).toHaveBeenCalledWith('07:30');

    // Clicking outside closes popup
    fireEvent.mouseDown(screen.getByTestId('outside-area'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Re-open, select minute 15 -> fires 18:15 (since controlled value prop remained 18:00) and closes popup
    fireEvent.click(trigger);
    const reopenedDialog = screen.getByRole('dialog', { name: /Giờ đón khách/i });
    fireEvent.click(within(within(reopenedDialog).getByLabelText('Cột phút')).getByRole('button', { name: '15' }));
    expect(onChange).toHaveBeenCalledWith('18:15');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Re-open and press Escape closes popup
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('CheckoutPage full concrete submit: picks Table-10 (5 tables, 52 guests), event 19:15 via wheel, setup Trước 3h (16:15), and posts exact payload', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(new Date('2026-12-08T09:00:00+07:00').getTime());

    const slots = [
      { code: 'MORNING', name: 'Ca Sáng', startTime: '07:30', endTime: '10:30', enabled: true },
      { code: 'LUNCH', name: 'Ca Trưa', startTime: '10:30', endTime: '14:30', enabled: true },
      { code: 'AFTERNOON', name: 'Ca Chiều', startTime: '14:30', endTime: '17:30', enabled: true },
      { code: 'DINNER', name: 'Ca Tối', startTime: '17:30', endTime: '21:30', enabled: true },
    ];

    vi.spyOn(bookingSettingsService, 'getPublicBookingSettings').mockResolvedValue({
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      maxAdvanceBookingDays: 90,
      table10PortionIncreasePercent: 60,
      table10PriceIncreasePercent: 60,
      serviceSlots: slots,
    });
    vi.spyOn(bookingSettingsService, 'getBookingAvailability').mockImplementation(async (date) => ({
      date,
      dateFull: false,
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      slots: slots.map((s) => ({ ...s, full: false, message: 'Đang mở nhận đặt' })),
    }));
    vi.spyOn(menuService, 'getMenuById').mockResolvedValue({
      id: 10,
      name: 'Thực đơn Tiệc Cưới Cao Cấp',
      description: 'Thực đơn mẫu',
      status: 'ACTIVE',
      items: [
        {
          id: 1,
          dishId: 1,
          dishCode: 'DISH-001',
          dishName: 'Gỏi Ngó Sen Tôm Thịt Hoàng Gia',
          dishPrice: 250000,
          quantityPerTable: 1,
          lineTotalPerTable: 250000,
          displayOrder: 1,
        },
      ],
      totalPricePerTable: 250000,
    } as any);
    vi.spyOn(orderService, 'previewMenu').mockImplementation(async (_menuId, tableCount, guestsPerTable) => {
      const unitPrice = guestsPerTable === 10 ? 400000 : 250000;
      const tc = tableCount || 6;
      return {
        tableCount: tc,
        guestsPerTable: guestsPerTable || 6,
        totalPerTableAmount: unitPrice,
        totalAmount: unitPrice * tc,
        canProceed: true,
        validationMessages: [],
        items: [
          {
            dishId: 1,
            dishCode: 'DISH-001',
            dishName: 'Gỏi Ngó Sen Tôm Thịt Hoàng Gia',
            unitPrice,
            quantityPerTable: 1,
            totalQuantity: tc,
            lineTotal: unitPrice * tc,
          },
        ],
        ingredientSummaries: [],
      } as any;
    });
    const createOrderSpy = vi.spyOn(orderService, 'createOrder').mockResolvedValue(
      makeConcreteOrder({ id: 888 })
    );

    render(
      <MemoryRouter initialEntries={['/checkout?menuId=10&tables=5&guestsPerTable=10&guests=52']}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/confirmation/:id" element={<div>Đã tới trang xác nhận 888</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Wait for CheckoutPage to initialize (min bookable date at 2026-12-08 09:00 + 24h is 2026-12-09)
    const eventTimeBtn = await screen.findByRole('button', { name: 'Giờ đón khách' });
    const setupTimeBtn = screen.getByRole('button', { name: 'Giờ vào setup' });

    // Pick 19:15 via TimeWheelPicker for Giờ đón khách
    fireEvent.click(eventTimeBtn);
    const eventDialog = screen.getByRole('dialog', { name: /Giờ đón khách/i });
    fireEvent.click(within(within(eventDialog).getByLabelText('Cột giờ')).getByRole('button', { name: '19' }));
    fireEvent.click(within(within(eventDialog).getByLabelText('Cột phút')).getByRole('button', { name: '15' }));
    expect(eventTimeBtn).toHaveTextContent('19:15');

    // Click "Trước 3h" preset -> setup snaps to 16:15 on 2026-12-09
    fireEvent.click(screen.getByRole('button', { name: 'Trước 3h' }));
    expect(setupTimeBtn).toHaveTextContent('16:15');
    expect(screen.getByText(/Setup lúc 16:15 ngày 09\/12\/2026.*sớm hơn giờ đón khách 3 giờ/i)).toBeInTheDocument();

    // Fill location and submit order
    fireEvent.change(screen.getByLabelText('Địa điểm tổ chức'), {
      target: { value: '128 Nguyễn Huệ, Quận 1, TP.HCM' },
    });

    const submitBtn = screen.getByRole('button', { name: /Xác nhận đặt tiệc/i });
    await waitFor(() => expect(submitBtn).toBeEnabled());
    fireEvent.submit(submitBtn.closest('form')!);

    await waitFor(() => {
      expect(createOrderSpy).toHaveBeenCalledTimes(1);
    });

    const sentPayload = createOrderSpy.mock.calls[0][0];
    expect(sentPayload.eventDateTime).toBe('2026-12-09T19:15:00+07:00');
    expect(sentPayload.setupDateTime).toBe('2026-12-09T16:15:00+07:00');
    expect(sentPayload.tableCount).toBe(5);
    expect(sentPayload.guestsPerTable).toBe(10);
    expect(sentPayload.guestCount).toBe(52);
    expect(await screen.findByText('Đã tới trang xác nhận 888')).toBeInTheDocument();
  });

  it('Setup time renders clearly across BookingConfirmationPage, PaymentResultPage, EmployeeOrderDetailPage, and AdminOrderDetailPage', async () => {
    const order = makeConcreteOrder({
      eventDateTime: '2026-12-20T19:15:00+07:00',
      setupDateTime: '2026-12-20T16:15:00+07:00',
    });

    // 1. BookingConfirmationPage
    vi.spyOn(orderService, 'getOrderById').mockResolvedValue(order);
    vi.spyOn(paymentService, 'status').mockResolvedValue({
      orderId: 777,
      orderStatus: 'PAID',
      paymentStatus: 'PAID',
      checkoutConfigured: true,
      reservation: null,
      transactions: [],
      statusHistories: [],
    });

    const confView = render(
      <MemoryRouter initialEntries={['/orders/confirmation/777']}>
        <Routes>
          <Route path="/orders/confirmation/:id" element={<BookingConfirmationPage />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/Giờ vào setup:/i)).toBeInTheDocument();
      expect(screen.getByText(/16:15/)).toBeInTheDocument();
    });
    confView.unmount();

    // 2. PaymentResultPage
    vi.spyOn(paymentService, 'reference').mockResolvedValue({
      orderId: 777,
      orderStatus: 'PAID',
      paymentStatus: 'PAID',
      checkoutConfigured: true,
      reservation: null,
      transactions: [
        {
          id: 1,
          orderId: 777,
          transactionReference: 'SEPAY777',
          provider: 'SEPAY',
          amount: 7500000,
          status: 'SUCCESS',
          expiresAt: '2026-12-13T10:15:00+07:00',
          createdAt: '2026-12-13T10:00:00+07:00',
        },
      ],
      statusHistories: [],
    });
    const payView = render(
      <MemoryRouter initialEntries={['/payment/result?reference=SEPAY777']}>
        <Routes>
          <Route path="/payment/result" element={<PaymentResultPage />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/Giờ vào setup:/i)).toBeInTheDocument();
      expect(screen.getByText(/16:15/)).toBeInTheDocument();
    });
    payView.unmount();

    // 3. EmployeeOrderDetailPage
    mockRole = 'ROLE_EMPLOYEE';
    vi.spyOn(orderService, 'getEmployeeOrderById').mockResolvedValue(order);
    const empView = render(
      <MemoryRouter initialEntries={['/employee/orders/777']}>
        <Routes>
          <Route path="/employee/orders/:id" element={<EmployeeOrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/Giờ vào setup:/i)).toBeInTheDocument();
      expect(screen.getByText(/16:15/)).toBeInTheDocument();
    });
    empView.unmount();

    // 4. AdminOrderDetailPage
    mockRole = 'ROLE_ADMIN';
    vi.spyOn(orderService, 'getAdminOrderById').mockResolvedValue(order);
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={['/admin/orders/777']}>
        <Routes>
          <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/Giờ vào setup:/i)).toBeInTheDocument();
      expect(screen.getByText(/16:15/)).toBeInTheDocument();
    });
  });
});
