import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { OrderProgress } from '@/components/OrderProgress';
import { AdminOrderDetailPage } from '@/pages/admin/AdminOrderDetailPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminCashFlowReportPage } from '@/pages/admin/AdminCashFlowReportPage';
import { AdminStockExportsPage } from '@/pages/admin/AdminStockExportsPage';
import { AdminBookingSettingsPage } from '@/pages/admin/AdminBookingSettingsPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminLayout } from '@/layouts/AdminLayout';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { EmployeeOrdersPage } from '@/pages/employee/EmployeeOrdersPage';
import { orderService } from '@/services/orderService';
import { paymentService } from '@/services/paymentService';
import { reportService } from '@/services/reportService';
import { stockExportService } from '@/services/stockExportService';
import { bookingSettingsService } from '@/services/bookingSettingsService';
import { apiClient } from '@/services/apiClient';
import type { OrderDto, Role } from '@/services/types';

const showToastMock = vi.fn();
let mockAuthState: {
  user: null | { id: number; fullName: string; email: string; role: Role };
  isAuthenticated: boolean;
  isLoading: boolean;
} = {
  user: { id: 1, fullName: 'Admin BanquetHub', email: 'admin@banquethub.vn', role: 'ROLE_ADMIN' },
  isAuthenticated: true,
  isLoading: false,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockAuthState,
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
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
    orderStatus: 'PAID',
    paymentStatus: 'PAID',
    items: [],
    statusHistories: [],
    createdAt: '2026-12-08T10:00:00+07:00',
    updatedAt: '2026-12-08T10:00:00+07:00',
    ...overrides,
  };
}

describe('Admin & Employee Portals, RBAC Guards, Reports & Stock Exports UI Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    showToastMock.mockReset();
    mockAuthState = {
      user: { id: 1, fullName: 'Admin BanquetHub', email: 'admin@banquethub.vn', role: 'ROLE_ADMIN' },
      isAuthenticated: true,
      isLoading: false,
    };
  });

  it('ProtectedRoute blocks ROLE_USER from accessing ROLE_ADMIN route with 403 UI and redirects unauthenticated users', () => {
    mockAuthState = {
      user: { id: 2, fullName: 'Khách A', email: 'user@banquethub.vn', role: 'ROLE_USER' },
      isAuthenticated: true,
      isLoading: false,
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                <div>Secret Admin Content</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Truy Cập Bị Từ Chối \(403\)/i)).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Content')).not.toBeInTheDocument();
    unmount();

    // Unauthenticated internal route redirects to /internal/login
    mockAuthState = { user: null, isAuthenticated: false, isLoading: false };
    render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <Routes>
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                <div>Admin Orders</div>
              </ProtectedRoute>
            }
          />
          <Route path="/internal/login" element={<div>Internal Login Portal</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Internal Login Portal')).toBeInTheDocument();
  });

  it('OrderProgress disables advance button when open cancellation request exists and shows cancellationReason when CANCELLED', async () => {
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

    const { unmount } = render(<OrderProgress order={paidOrder} role="employee" />);

    await waitFor(() => {
      expect(screen.getByText(/tạm khóa cập nhật tiến độ phục vụ/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Bắt đầu chuẩn bị bếp/i })).toBeDisabled();
    unmount();

    const cancelledOrder = makeOrder({
      orderStatus: 'CANCELLED',
      paymentStatus: 'REFUNDED',
      cancellationReason: 'Khách dời tiệc do bão',
    });
    render(<OrderProgress order={cancelledOrder} role="admin" />);
    expect(screen.getByText(/Lý do: Khách dời tiệc do bão/i)).toBeInTheDocument();
    expect(screen.getByText(/xác nhận hoàn tiền/i)).toBeInTheDocument();
  });

  it('AdminOrderDetailPage validates empty decisionNote on reject and calls approveCancellationRequest on approve', async () => {
    const paidOrder = makeOrder();
    vi.spyOn(orderService, 'getAdminOrderById').mockResolvedValue(paidOrder);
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
    const rejectSpy = vi.spyOn(orderService, 'rejectCancellationRequest').mockResolvedValue({} as any);
    const approveSpy = vi.spyOn(orderService, 'approveCancellationRequest').mockResolvedValue({} as any);

    render(
      <MemoryRouter initialEntries={['/admin/orders/523']}>
        <Routes>
          <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    const rejectBtn = await screen.findByRole('button', { name: /Từ chối yêu cầu/i });
    fireEvent.click(rejectBtn);
    expect(rejectSpy).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('lý do từ chối'), 'error');

    fireEvent.change(screen.getByPlaceholderText(/Mã tham chiếu giao dịch hoàn/i), {
      target: { value: 'FT-REF-999' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Duyệt hủy/i }));

    await waitFor(() => {
      expect(approveSpy).toHaveBeenCalledWith(
        10,
        expect.objectContaining({
          stockResolution: 'RESTOCK_INGREDIENTS',
          refundAmount: 5000000,
          refundReference: 'FT-REF-999',
        })
      );
    });
  });

  it('AdminDashboardPage renders Vietnamese cost breakdown labels and empty-cost fallback cleanly', async () => {
    vi.spyOn(reportService, 'getDashboardOverview').mockResolvedValue({ data: {} } as any);
    vi.spyOn(reportService, 'getRevenueChart').mockResolvedValue({ data: [] } as any);
    vi.spyOn(reportService, 'getOrderStatusDistribution').mockResolvedValue({ data: [] } as any);
    vi.spyOn(reportService, 'getCostStructure').mockResolvedValue({
      data: [
        { name: 'Nguyên liệu', amount: 0, percentage: 0 },
        { name: 'Nhân công', amount: 0, percentage: 0 },
        { name: 'Chi phí vận hành', amount: 0, percentage: 0 },
      ],
    } as any);
    vi.spyOn(reportService, 'getDashboardAlerts').mockResolvedValue({ data: [] } as any);

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Chưa ghi nhận chi phí nào trong khoảng thời gian này/i)).toBeInTheDocument();
    });
    expect(screen.getAllByText('Nguyên liệu').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Nhân công').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Chi phí vận hành').length).toBeGreaterThan(0);
  });

  it('AdminCashFlowReportPage renders 4th outflow row for customer refunds (ISS-19)', async () => {
    vi.spyOn(reportService, 'getCashFlowReport').mockResolvedValue({
      data: {
        simulatedInflow: 20000000,
        paidToSuppliers: 5000000,
        paidSalaries: 4000000,
        paidOperatingExpenses: 1000000,
        refundedToCustomers: 2500000,
        recordedOutflow: 12500000,
        netCashFlow: 7500000,
        outstandingSupplierDebt: 0,
        unpaidSalaries: 0,
        unpaidOperatingExpenses: 0,
        dailyCashFlow: [],
      },
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin/reports/cash-flow']}>
        <AdminCashFlowReportPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Hoàn tiền khách hàng \(hủy đơn\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/^2\.500\.000/)).toBeInTheDocument();
  });

  it('AdminBookingSettingsPage blocks out-of-range slot configuration before hitting API', async () => {
    vi.spyOn(bookingSettingsService, 'getAdminBookingSettings').mockResolvedValueOnce({
      dailyLimitEnabled: true,
      maxOrdersPerDay: 5,
      slotLimitEnabled: true,
      maxOrdersPerSlot: 10, // Invalid: slot limit > daily limit
      countedStatuses: ['PENDING_PAYMENT', 'PAID', 'PREPARING'],
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      serviceSlots: [
        { code: 'MORNING', name: 'Ca Sáng', startTime: '07:30', endTime: '10:30', enabled: true },
      ],
    });
    const updateSpy = vi.spyOn(bookingSettingsService, 'updateAdminBookingSettings').mockResolvedValue({} as any);

    render(
      <MemoryRouter initialEntries={['/admin/booking-settings']}>
        <AdminBookingSettingsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Cấu hình nhận tiệc & công suất phục vụ/i)).toBeInTheDocument();
    });

    const form = document.querySelector('form')!;
    fireEvent.submit(form);

    expect(
      screen.getByText('Số đơn tối đa mỗi ca không được lớn hơn số đơn tối đa trong ngày.')
    ).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('AdminStockExportsPage renders synced PENDING and IN_PROGRESS statuses (Phase 1 enum fix)', async () => {
    vi.spyOn(stockExportService, 'listRequests').mockResolvedValue([
      {
        id: 1,
        code: 'PXK-000001',
        orderId: 523,
        orderCodeSnapshot: 'ORD-20261208-0523',
        recipientName: 'Bếp trưởng Minh',
        purpose: 'Xuất nấu tiệc tối',
        neededAt: '2026-12-15T14:00:00+07:00',
        status: 'PENDING',
        exportBatchCount: 0,
        requestedByName: 'Nhân viên Bếp',
        items: [],
        batches: [],
        createdAt: '2026-12-08T10:00:00+07:00',
      } as any,
      {
        id: 2,
        code: 'PXK-000002',
        orderId: 524,
        orderCodeSnapshot: 'ORD-20261208-0524',
        recipientName: 'Bếp phó Lan',
        purpose: 'Xuất đợt 2',
        neededAt: '2026-12-15T16:00:00+07:00',
        status: 'IN_PROGRESS',
        exportBatchCount: 1,
        requestedByName: 'Nhân viên Bếp',
        items: [],
        batches: [],
        createdAt: '2026-12-08T11:00:00+07:00',
      } as any,
    ]);
    vi.spyOn(stockExportService, 'getActiveIngredients').mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={['/admin/inventory/exports']}>
        <AdminStockExportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('PXK-000001')).toBeInTheDocument();
    });
    expect(screen.getAllByText('Chờ xuất kho').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Đang xuất nhiều đợt').length).toBeGreaterThan(0);
  });

  it('AdminLayout displays cancellation notification bell & sidebar count and opens request dropdown', async () => {
    vi.spyOn(orderService, 'getAdminCancellationRequests').mockResolvedValueOnce({
      content: [
        {
          id: 91,
          orderId: 523,
          orderCode: 'ORD-20261208-0523',
          orderTotalAmount: 5000000,
          customerName: 'Nguyễn Văn A',
          source: 'CUSTOMER',
          status: 'PENDING_REVIEW',
          reason: 'Gia đình có việc đột xuất cần dời lịch',
          stockResolution: 'NONE',
          refundAmount: 5000000,
          createdAt: '2026-12-08T11:00:00+07:00',
          updatedAt: '2026-12-08T11:00:00+07:00',
          hasStockExportRequests: false,
        },
      ],
      totalPages: 1,
      totalElements: 1,
      number: 0,
      size: 50,
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="orders" element={<div>Orders Workspace</div>} />
            <Route path="orders/:id" element={<div>Admin Detail 523</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const bellBtn = await screen.findByRole('button', { name: /Thông báo yêu cầu hủy tiệc/i });
    expect(bellBtn).toHaveTextContent('1');

    fireEvent.click(bellBtn);
    await waitFor(() => {
      expect(screen.getByText(/Yêu cầu hủy tiệc cần xử lý \(1\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Gia đình có việc đột xuất cần dời lịch/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/ORD-20261208-0523 • Nguyễn Văn A/i));
    await waitFor(() => {
      expect(screen.getByText('Admin Detail 523')).toBeInTheDocument();
    });
  });

  it('AdminOrdersPage highlights pending cancellation orders, shows banner, and filters by hasCancellationRequest', async () => {
    const cancelOrder = makeOrder({
      id: 523,
      orderCode: 'ORD-20261208-0523',
      orderStatus: 'PAID',
      paymentStatus: 'PAID',
      openCancellationRequestId: 91,
      openCancellationRequestStatus: 'PENDING_REVIEW',
      openCancellationReason: 'Khách cần hủy do thay đổi kế hoạch',
    });
    const normalOrder = makeOrder({
      id: 524,
      orderCode: 'ORD-20261208-0524',
      customerName: 'Trần Thị B',
      orderStatus: 'PAID',
      paymentStatus: 'PAID',
    });

    const ordersSpy = vi.spyOn(orderService, 'getAdminOrders').mockResolvedValue({
      content: [cancelOrder, normalOrder],
      totalPages: 1,
      totalElements: 2,
      number: 0,
      size: 10,
    } as any);

    vi.spyOn(orderService, 'getAdminCancellationRequests').mockResolvedValue({
      content: [
        {
          id: 91,
          orderId: 523,
          orderCode: 'ORD-20261208-0523',
          orderTotalAmount: 5000000,
          customerName: 'Nguyễn Văn A',
          source: 'CUSTOMER',
          status: 'PENDING_REVIEW',
          reason: 'Khách cần hủy do thay đổi kế hoạch',
          stockResolution: 'NONE',
          refundAmount: 5000000,
          createdAt: '2026-12-08T11:00:00+07:00',
          updatedAt: '2026-12-08T11:00:00+07:00',
          hasStockExportRequests: false,
        },
      ],
      totalPages: 1,
      totalElements: 1,
      number: 0,
      size: 50,
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <Routes>
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Có 1 đơn tiệc đang yêu cầu hủy \/ chờ hoàn tiền/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Yêu cầu hủy \(Chờ duyệt\)/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Xử lý hủy/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Yêu cầu hủy \(1\)/i }));
    await waitFor(() => {
      expect(ordersSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ hasCancellationRequest: true })
      );
    });
  });

  it('AdminOverviewPage and EmployeeOrdersPage surface pending cancellation warnings clearly', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        data: {
          pendingPayment: 1,
          paid: 2,
          preparing: 0,
          completed: 3,
          paymentReview: 0,
          failedEmails: 0,
          pendingCancellationRequests: 2,
        },
      },
    } as any);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminOverviewPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Có 2 yêu cầu hủy tiệc đang chờ Quản trị viên xử lý/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Yêu cầu hủy tiệc & hoàn tiền/i)).toBeInTheDocument();
    unmount();

    vi.spyOn(orderService, 'getEmployeeOrders').mockResolvedValueOnce({
      content: [
        makeOrder({
          id: 523,
          orderCode: 'ORD-20261208-0523',
          orderStatus: 'PAID',
          paymentStatus: 'PAID',
          openCancellationRequestStatus: 'PENDING_REVIEW',
        }),
      ],
      totalPages: 1,
      totalElements: 1,
      number: 0,
      size: 10,
    } as any);

    render(
      <MemoryRouter initialEntries={['/employee/orders']}>
        <EmployeeOrdersPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Tạm dừng — Yêu cầu hủy/i)).toBeInTheDocument();
    });
  });

  it('OrderProgress blocks Admin/Employee from confirming COMPLETED before banquet service date and allows it once service date arrives', async () => {
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockResolvedValue([]);
    const updateStatusSpy = vi
      .spyOn(orderService, 'updateStatus')
      .mockImplementation(async (_role, id, status) => makeOrder({ id, orderStatus: status }));

    const futureIso = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const futurePreparingOrder = makeOrder({
      id: 15,
      orderCode: 'ORD-20261220-0015',
      orderStatus: 'PREPARING',
      paymentStatus: 'PAID',
      eventDateTime: futureIso,
    });

    const { unmount } = render(<OrderProgress order={futurePreparingOrder} role="admin" />);

    const completeBtn = await screen.findByRole('button', { name: /Xác nhận hoàn thành tiệc/i });
    expect(completeBtn).toBeDisabled();
    expect(
      screen.getByText(/Chưa đến ngày phục vụ tiệc.*chỉ có thể xác nhận hoàn thành từ ngày diễn ra sự kiện/i)
    ).toBeInTheDocument();
    fireEvent.click(completeBtn);
    expect(updateStatusSpy).not.toHaveBeenCalled();
    unmount();

    // Once service date has arrived (today/past), confirming COMPLETED is enabled and calls API
    const pastIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const duePreparingOrder = makeOrder({
      id: 14,
      orderCode: 'ORD-20261215-0014',
      orderStatus: 'PREPARING',
      paymentStatus: 'PAID',
      eventDateTime: pastIso,
    });
    const onUpdateMock = vi.fn();
    render(<OrderProgress order={duePreparingOrder} role="admin" onUpdate={onUpdateMock} />);

    const enabledCompleteBtn = await screen.findByRole('button', { name: /Xác nhận hoàn thành tiệc/i });
    await waitFor(() => {
      expect(enabledCompleteBtn).not.toBeDisabled();
    });
    fireEvent.click(enabledCompleteBtn);

    await waitFor(() => {
      expect(updateStatusSpy).toHaveBeenCalledWith('admin', 14, 'COMPLETED');
      expect(onUpdateMock).toHaveBeenCalledWith(expect.objectContaining({ orderStatus: 'COMPLETED' }));
    });
  });
});
