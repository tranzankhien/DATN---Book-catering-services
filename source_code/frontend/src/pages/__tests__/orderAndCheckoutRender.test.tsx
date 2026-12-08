// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { OrderDetailPage } from '../OrderDetailPage';
import { AdminOrderDetailPage } from '../admin/AdminOrderDetailPage';
import { CheckoutPage } from '../CheckoutPage';
import { OrderProgress } from '../../components/OrderProgress';
import { orderService } from '../../services/orderService';
import { paymentService } from '../../services/paymentService';
import { bookingSettingsService } from '../../services/bookingSettingsService';
import { menuService } from '../../services/menuService';
import type { OrderDto } from '../../services/types';

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 1, fullName: 'Khách Test', email: 'user@banquethub.vn', phone: '0912345678', role: 'ROLE_USER' },
    isAuthenticated: true,
  }),
}));

vi.mock('../../hooks/useToast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock('../../components/EventLocationField', () => ({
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
    guestCount: 50,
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

describe('Frontend Component Render & Hooks Stability Tests', () => {
  beforeEach(() => {
    cleanup();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('OrderDetailPage renders cleanly from loading -> PENDING_PAYMENT without React hooks crash', async () => {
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
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('ORD-20261208-0523').length).toBeGreaterThan(0);
    });
    expect(screen.getByRole('button', { name: 'Hủy đơn tiệc' })).toBeEnabled();
  });

  it('OrderDetailPage renders PAID order with cancellation request button and history', async () => {
    const paidOrder = makeOrder({ orderStatus: 'PAID', paymentStatus: 'PAID' });
    vi.spyOn(orderService, 'getOrderById').mockResolvedValueOnce(paidOrder);
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockResolvedValueOnce([]);
    vi.spyOn(paymentService, 'status').mockResolvedValue({
      orderId: 523,
      orderStatus: 'PAID',
      paymentStatus: 'PAID',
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
      expect(screen.getByRole('button', { name: /Gửi yêu cầu hủy/i })).toBeInTheDocument();
    });
  });

  it('OrderProgress disables advance button when open cancellation request exists', async () => {
    const paidOrder = makeOrder({ orderStatus: 'PAID', paymentStatus: 'PAID' });
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockResolvedValueOnce([
      {
        id: 10,
        orderId: 523,
        orderCode: 'ORD-20261208-0523',
        orderTotalAmount: 5000000,
        customerName: 'Nguyễn Văn A',
        source: 'CUSTOMER',
        status: 'PENDING_REVIEW',
        reason: 'Khách cần dời ngày tiệc',
        stockResolution: 'NONE',
        refundAmount: 5000000,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        hasStockExportRequests: false,
      },
    ]);

    render(<OrderProgress order={paidOrder} role="employee" />);

    await waitFor(() => {
      expect(screen.getByText(/tạm khóa cập nhật tiến độ phục vụ/i)).toBeInTheDocument();
    });
    const advanceBtn = screen.getByRole('button', { name: /Bắt đầu chuẩn bị bếp/i });
    expect(advanceBtn).toBeDisabled();
  });

  it('AdminOrderDetailPage renders PAID order and cancellation review panel cleanly', async () => {
    const paidOrder = makeOrder({ orderStatus: 'PAID', paymentStatus: 'PAID' });
    vi.spyOn(orderService, 'getAdminOrderById').mockResolvedValueOnce(paidOrder);
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockResolvedValue([
      {
        id: 10,
        orderId: 523,
        orderCode: 'ORD-20261208-0523',
        orderTotalAmount: 5000000,
        customerName: 'Nguyễn Văn A',
        source: 'CUSTOMER',
        status: 'PENDING_REVIEW',
        reason: 'Khách đổi kế hoạch',
        stockResolution: 'NONE',
        refundAmount: 5000000,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        hasStockExportRequests: true,
      },
    ]);
    vi.spyOn(paymentService, 'status').mockResolvedValue({
      orderId: 523,
      orderStatus: 'PAID',
      paymentStatus: 'PAID',
      checkoutConfigured: true,
      reservation: null,
      transactions: [],
      statusHistories: [],
    });

    render(
      <MemoryRouter initialEntries={['/admin/orders/523']}>
        <Routes>
          <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Xử lý yêu cầu hủy/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Duyệt hủy/i })).toBeInTheDocument();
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
      items: [{ id: 1, dishId: 1, dishCode: 'D01', dishName: 'Món 1', dishPrice: 100000, quantityPerTable: 1, lineTotalPerTable: 100000, displayOrder: 1 }],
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
      expect(screen.getByText(/48h/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Chọn nhanh ca phục vụ/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/đơn trong ngày/i)).not.toBeInTheDocument();
  });
});
