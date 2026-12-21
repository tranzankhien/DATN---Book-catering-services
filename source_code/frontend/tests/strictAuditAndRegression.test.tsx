import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AxiosError, AxiosHeaders } from 'axios';
import { HeroDishCarousel } from '@/components/home/HeroDishCarousel';
import { HomePage } from '@/pages/HomePage';
import { OrderDetailPage } from '@/pages/OrderDetailPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { MenusPage } from '@/pages/MenusPage';
import { MenuDetailPage } from '@/pages/MenuDetailPage';
import { AdminStockReceiptCreatePage } from '@/pages/admin/AdminStockReceiptCreatePage';
import { AdminExpensesPage } from '@/pages/admin/AdminExpensesPage';
import { AdminEmployeesPage } from '@/pages/admin/AdminEmployeesPage';
import { AdminInventoryReportPage } from '@/pages/admin/AdminInventoryReportPage';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { extractErrorMessage } from '@/services/apiClient';
import { catalogService } from '@/services/catalogService';
import { bookingSettingsService } from '@/services/bookingSettingsService';
import { orderService } from '@/services/orderService';
import { paymentService } from '@/services/paymentService';
import { supplierService } from '@/services/supplierService';
import { inventoryService } from '@/services/inventoryService';
import { menuService } from '@/services/menuService';
import { expenseService } from '@/services/expenseService';
import { employeeService } from '@/services/employeeService';
import { reportService } from '@/services/reportService';
import type { DishSummaryDto, MenuDto, OrderDto, Role } from '@/services/types';

const showToastMock = vi.fn();
const registerMock = vi.fn();

let mockAuthState: {
  user: null | { id: number; fullName: string; email: string; phone?: string; role: Role };
  isAuthenticated: boolean;
  isLoading: boolean;
} = {
  user: { id: 1, fullName: 'Khách Test', email: 'user@banquethub.vn', phone: '0912345678', role: 'ROLE_USER' },
  isAuthenticated: true,
  isLoading: false,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    ...mockAuthState,
    register: registerMock,
    verifyEmail: vi.fn(),
    loginCustomer: vi.fn(),
    loginInternal: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

function makeDish(overrides: Partial<DishSummaryDto> = {}): DishSummaryDto {
  return {
    id: 1,
    code: 'D001',
    name: 'Tôm sú hấp bia',
    description: 'Món khai vị',
    imageUrl: '',
    price: 180000,
    priceTable10: 288000,
    effectivePriceTable10: 288000,
    status: 'ACTIVE',
    categoryId: 1,
    categoryName: 'Hải sản',
    ingredientCount: 2,
    ...overrides,
  };
}

function makeOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: 777,
    orderCode: 'ORD-20261210-0777',
    customerName: 'Nguyễn Văn Test',
    customerPhone: '0912345678',
    customerEmail: 'user@banquethub.vn',
    eventDateTime: '2026-12-25T18:00:00+07:00',
    tableCount: 4,
    guestCount: 24,
    guestsPerTable: 6,
    eventLocation: 'Sảnh Ruby',
    totalAmount: 4000000,
    orderStatus: 'PAID',
    paymentStatus: 'PAID',
    items: [
      {
        id: 1,
        dishId: 1,
        dishNameSnapshot: 'Tôm sú hấp bia',
        unitPriceSnapshot: 180000,
        quantityPerTable: 1,
        totalQuantity: 4,
        lineTotal: 720000,
      },
    ],
    statusHistories: [],
    createdAt: '2026-12-10T10:00:00+07:00',
    updatedAt: '2026-12-10T10:00:00+07:00',
    ...overrides,
  };
}

function makeMenu(overrides: Partial<MenuDto> = {}): MenuDto {
  return {
    id: 1,
    code: 'MN001',
    name: 'Set Tiệc Mẫu',
    description: 'Mô tả set tiệc',
    imageUrl: '',
    status: 'ACTIVE',
    pricePerTable: 2000000,
    pricePerTable6: 2000000,
    pricePerTable10: 5000000,
    itemsCount: 1,
    items: [
      {
        id: 1,
        dishId: 1,
        dishCode: 'D001',
        dishName: 'Tôm sú hấp bia',
        categoryName: 'Hải sản',
        dishPrice: 2000000,
        quantityPerTable: 1,
        lineTotalPerTable: 2000000,
        displayOrder: 0,
      },
    ],
    createdAt: '2026-12-10T10:00:00+07:00',
    updatedAt: '2026-12-10T10:00:00+07:00',
    ...overrides,
  };
}

describe('Strict Frontend Audit & Regression Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    showToastMock.mockReset();
    registerMock.mockReset();
    sessionStorage.clear();
    mockAuthState = {
      user: { id: 1, fullName: 'Khách Test', email: 'user@banquethub.vn', phone: '0912345678', role: 'ROLE_USER' },
      isAuthenticated: true,
      isLoading: false,
    };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('BUG UI: HeroDishCarousel không được gắn nhãn "/ bàn 10 khách" lên mức giá bàn 6 khách (dish.price)', () => {
    const dish = makeDish({ price: 180000, effectivePriceTable10: 288000 });
    render(
      <MemoryRouter>
        <HeroDishCarousel items={[dish]} loading={false} />
      </MemoryRouter>
    );

    const text = document.body.textContent || '';
    const showsTable6Price = text.includes('180.000');
    const saysTable10Label = text.includes('/ bàn 10 khách');

    // Nếu hiển thị giá bàn 6 khách (180.000) thì nhãn phải là bàn 6 khách; nếu nhãn là / bàn 10 khách thì giá phải là 288.000!
    expect(showsTable6Price && saysTable10Label).toBe(false);
  });

  it('BUG UI: OrderDetailPage không được hiển thị trạng thái giữ kho WEEKLY_COMMITTED thành "Đã giải phóng"', async () => {
    const order = makeOrder({
      reservation: {
        id: 99,
        orderId: 777,
        orderCode: 'ORD-20261210-0777',
        status: 'WEEKLY_COMMITTED',
        expiresAt: '2026-12-10T10:15:00+07:00',
        eventWeekStart: '2026-12-21',
        eventWeekEnd: '2026-12-27',
        items: [],
      },
    });

    vi.spyOn(orderService, 'getOrderById').mockResolvedValue(order);
    vi.spyOn(orderService, 'getOrderCancellationRequests').mockResolvedValue([]);
    vi.spyOn(paymentService, 'status').mockResolvedValue({
      orderId: 777,
      orderStatus: 'PAID',
      paymentStatus: 'PAID',
      checkoutConfigured: true,
      reservation: order.reservation!,
      transactions: [],
      statusHistories: [],
    });

    render(
      <MemoryRouter initialEntries={['/my-orders/777']}>
        <Routes>
          <Route path="/my-orders/:id" element={<OrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Khóa giữ kho nguyên liệu/i)).toBeInTheDocument();
    });

    expect(screen.queryByText(/^Đã giải phóng$/i)).not.toBeInTheDocument();
  });

  it('BUG VALIDATION: RegisterPage phải chặn số điện thoại 9 chữ số (091234567) đồng bộ với backend (10-11 số)', async () => {
    mockAuthState = { user: null, isAuthenticated: false, isLoading: false };

    const { container } = render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/Nguyễn Văn An/i), { target: { value: 'Nguyễn Văn A' } });
    fireEvent.change(screen.getByPlaceholderText(/khach@example\.com/i), { target: { value: 'valid@example.com' } });
    fireEvent.change(screen.getByPlaceholderText(/0901234567/i), { target: { value: '091234567' } });
    fireEvent.change(screen.getByPlaceholderText(/Tối thiểu 8 ký tự/i), { target: { value: 'StrongPass1' } });
    fireEvent.change(screen.getByPlaceholderText(/Nhập lại mật khẩu/i), { target: { value: 'StrongPass1' } });

    const form = container.querySelector('form')!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText(/Số điện thoại không đúng định dạng Việt Nam/i)).toBeInTheDocument();
    });
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('BUG TIMEZONE: AdminStockReceiptCreatePage phải dùng ngày hiện tại theo giờ Việt Nam (+07:00), không bị lùi 1 ngày vào 00:00–06:59', async () => {
    // 2026-12-10T18:30:00Z == 2026-12-11 01:30:00 +07:00 (ngày VN là 2026-12-11, UTC là 2026-12-10)
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-10T18:30:00.000Z'));

    vi.spyOn(supplierService, 'getSuppliers').mockResolvedValue([]);
    vi.spyOn(inventoryService, 'getInventoryIngredients').mockResolvedValue([]);

    render(
      <MemoryRouter>
        <AdminStockReceiptCreatePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(supplierService.getSuppliers).toHaveBeenCalled();
    });

    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    expect(dateInput).not.toBeNull();
    expect(dateInput.value).toBe('2026-12-11');
  });

  it('RBAC ProtectedRoute: Chặn truy cập sai vai trò (403) và điều hướng đúng trang login khi chưa đăng nhập', () => {
    // 1. Unauthenticated vào /admin/orders -> redirect /internal/login
    mockAuthState = { user: null, isAuthenticated: false, isLoading: false };
    render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <Routes>
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                <div>Admin Orders Content</div>
              </ProtectedRoute>
            }
          />
          <Route path="/internal/login" element={<div>Internal Login Page</div>} />
          <Route path="/login" element={<div>Customer Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Internal Login Page')).toBeInTheDocument();

    // 2. ROLE_EMPLOYEE vào /admin/orders -> 403 UI
    mockAuthState = {
      user: { id: 2, fullName: 'Staff', email: 'emp@banquethub.vn', role: 'ROLE_EMPLOYEE' },
      isAuthenticated: true,
      isLoading: false,
    };
    render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <Routes>
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                <div>Admin Orders Content</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText(/Truy Cập Bị Từ Chối \(403\)/i)).toBeInTheDocument();
    expect(screen.queryByText('Admin Orders Content')).not.toBeInTheDocument();
  });

  it('apiClient.extractErrorMessage maps HTTP statuses, timeouts, network errors, and validationErrors cleanly', () => {
    const headers = new AxiosHeaders();
    const makeErr = (status?: number, code?: string, data?: unknown) =>
      new AxiosError('Request failed with status code ' + status, code, { headers }, undefined, status ? {
        status,
        statusText: 'Err',
        headers,
        config: { headers },
        data,
      } : undefined);

    expect(extractErrorMessage(makeErr(400, undefined, { validationErrors: { phone: 'SĐT sai' } }))).toBe('SĐT sai');
    expect(extractErrorMessage(makeErr(401, undefined, {}))).toContain('Phiên đăng nhập');
    expect(extractErrorMessage(makeErr(403, undefined, {}))).toContain('không có quyền');
    expect(extractErrorMessage(makeErr(413, undefined, {}))).toContain('vượt quá dung lượng');
    expect(extractErrorMessage(makeErr(429, undefined, {}))).toContain('quá nhanh');
    expect(extractErrorMessage(makeErr(500, undefined, {}))).toContain('máy chủ');
    expect(extractErrorMessage(makeErr(undefined, 'ECONNABORTED'))).toContain('quá thời gian');
    expect(extractErrorMessage(makeErr(undefined, 'ERR_NETWORK'))).toContain('Không thể kết nối');
  });

  it('BUG UI: MenusPage sắp xếp giá tăng dần ở chế độ Bàn 10 người phải dựa theo pricePerTable10, không dùng pricePerTable (bàn 6)', async () => {
    const expensiveTable10 = makeMenu({
      id: 1,
      code: 'MN-A',
      name: 'Set Alpha',
      pricePerTable: 2000000,
      pricePerTable10: 5000000,
    });
    const cheaperTable10 = makeMenu({
      id: 2,
      code: 'MN-B',
      name: 'Set Beta',
      pricePerTable: 3000000,
      pricePerTable10: 4000000,
    });

    vi.spyOn(menuService, 'getActiveMenus').mockResolvedValue([expensiveTable10, cheaperTable10]);

    render(
      <MemoryRouter>
        <MenusPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Set Alpha')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Bàn 10 người/i }));
    const sortSelect = screen.getAllByRole('combobox')[0] as HTMLSelectElement;
    fireEvent.change(sortSelect, { target: { value: 'price-asc' } });

    const headings = Array.from(document.querySelectorAll('h3')).map((h) => h.textContent?.trim());
    // Ở chế độ Bàn 10 người: Set Beta (4.000.000) < Set Alpha (5.000.000) nên Set Beta phải đứng trước
    expect(headings).toEqual(['Set Beta', 'Set Alpha']);
  });

  it('BUG UI: MenuDetailPage ở chế độ mặc định Bàn 6 khách không được hiển thị câu "Định lượng chuẩn xác cho 10 khách ăn no"', async () => {
    vi.spyOn(menuService, 'getMenuById').mockResolvedValue(makeMenu());

    render(
      <MemoryRouter initialEntries={['/menus/1']}>
        <Routes>
          <Route path="/menus/:id" element={<MenuDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Set Tiệc Mẫu' })).toBeInTheDocument();
    });

    // Mặc định đang chọn "Bàn 6 khách" -> nội dung định lượng phải là 6 khách, không được ghi cứng "10 khách ăn no"
    expect(screen.queryByText(/Định lượng chuẩn xác cho 10 khách ăn no/i)).not.toBeInTheDocument();
  });

  it('BUG TIMEZONE: AdminExpensesPage modal tạo mới phải dùng ngày Việt Nam (+07:00) lúc 01:30 sáng (UTC 18:30 hôm trước)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-10T18:30:00.000Z'));

    vi.spyOn(expenseService, 'getExpenses').mockResolvedValue({
      success: true,
      message: 'OK',
      data: { content: [], totalElements: 0, totalPages: 1, number: 0 },
      timestamp: '2026-12-10T18:30:00Z',
    });
    vi.spyOn(expenseService, 'getExpenseSummary').mockResolvedValue({
      success: true,
      message: 'OK',
      data: { totalExpenses: 0, totalPaid: 0, totalUnpaid: 0, totalCount: 0, breakdownByCategory: [] },
      timestamp: '2026-12-10T18:30:00Z',
    });

    render(
      <MemoryRouter>
        <AdminExpensesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(expenseService.getExpenses).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Thêm chi phí vận hành/i }));

    await waitFor(() => {
      expect(screen.getByText('Thêm mới khoản chi phí vận hành')).toBeInTheDocument();
    });
    const dateInputs = document.querySelectorAll('input[type="date"]');
    const dateInput = dateInputs[dateInputs.length - 1] as HTMLInputElement;
    expect(dateInput).toBeDefined();
    expect(dateInput.value).toBe('2026-12-11');
  });

  it('BUG TIMEZONE: AdminEmployeesPage modal thêm nhân viên phải dùng ngày vào làm theo giờ Việt Nam (+07:00)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-10T18:30:00.000Z'));

    vi.spyOn(employeeService, 'getEmployees').mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 1,
    });

    render(
      <MemoryRouter>
        <AdminEmployeesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(employeeService.getEmployees).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Thêm nhân viên mới/i }));

    await waitFor(() => {
      expect(document.querySelector('input[type="date"]')).not.toBeNull();
    });
    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    expect(dateInput.value).toBe('2026-12-11');
  });

  it('BUG UI: HomePage thẻ món nổi bật không được gắn nhãn "Giá / 01 bàn (10 khách)" cho mức giá bàn 6 khách (dish.price)', async () => {
    const dish = makeDish({ price: 180000, effectivePriceTable10: 288000 });
    vi.spyOn(catalogService, 'getPublicCategories').mockResolvedValue([]);
    vi.spyOn(catalogService, 'getPublicDishes').mockResolvedValue([dish]);
    vi.spyOn(bookingSettingsService, 'getPublicBookingSettings').mockRejectedValue(new Error('skip'));

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Thực đơn tiệc đặc sắc')).toBeInTheDocument();
    });

    const featuredCard = document.querySelector('article');
    expect(featuredCard).not.toBeNull();
    const cardText = featuredCard!.textContent || '';
    const hasTable6Price = cardText.includes('180.000');
    const hasTable10Label = cardText.includes('Giá / 01 bàn (10 khách)');

    expect(hasTable6Price && hasTable10Label).toBe(false);
  });

  it('AdminInventoryReportPage hỗ trợ phân trang cho cả 2 tab Định giá nguyên liệu và Nhập hàng theo NCC', async () => {
    vi.spyOn(reportService, 'getInventoryOverview').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        totalIngredientsCount: 12,
        estimatedInventoryValuation: 12000000,
        confirmedPurchasesAmount: 8000000,
        totalConsumedCost: 4000000,
        lowStockCount: 0,
      },
      timestamp: '2026-12-20T00:00:00Z',
    });
    vi.spyOn(reportService, 'getIngredientValuation').mockResolvedValue({
      success: true,
      message: 'OK',
      data: Array.from({ length: 12 }, (_, i) => ({
        ingredientId: i + 1,
        name: `Nguyên liệu #${i + 1}`,
        unit: 'kg',
        currentStock: 10,
        minStockThreshold: 2,
        avgUnitCost: 100000,
        totalValue: 1000000,
        lowStock: false,
      })),
      timestamp: '2026-12-20T00:00:00Z',
    });
    vi.spyOn(reportService, 'getSupplierPurchases').mockResolvedValue({
      success: true,
      message: 'OK',
      data: Array.from({ length: 12 }, (_, i) => ({
        supplierId: i + 1,
        supplierName: `Nhà cung cấp #${i + 1}`,
        supplierPhone: `09000000${String(i + 1).padStart(2, '0')}`,
        confirmedReceiptsCount: 2,
        totalPurchasedAmount: 2000000,
        totalPaidAmount: 1500000,
        outstandingDebt: 500000,
      })),
      timestamp: '2026-12-20T00:00:00Z',
    });

    render(
      <MemoryRouter>
        <AdminInventoryReportPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Nguyên liệu #1')).toBeInTheDocument();
    });

    // Trang 1 hiển thị 1..10, chưa hiện mục #11
    expect(screen.getByText('Nguyên liệu #10')).toBeInTheDocument();
    expect(screen.queryByText('Nguyên liệu #11')).not.toBeInTheDocument();
    expect(screen.getByText('1 - 10')).toBeInTheDocument();

    // Sang trang 2 của tab Định giá nguyên liệu
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getByText('Nguyên liệu #11')).toBeInTheDocument();
    expect(screen.getByText('Nguyên liệu #12')).toBeInTheDocument();
    expect(screen.queryByText('Nguyên liệu #1')).not.toBeInTheDocument();

    // Chuyển sang tab Nhà cung cấp -> có phân trang độc lập 1..10 và trang 2 (11..12)
    fireEvent.click(screen.getByRole('button', { name: /Nhập hàng & Công nợ theo NCC \(12\)/i }));
    expect(screen.getByText('Nhà cung cấp #1')).toBeInTheDocument();
    expect(screen.queryByText('Nhà cung cấp #11')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getByText('Nhà cung cấp #11')).toBeInTheDocument();
    expect(screen.getByText('Nhà cung cấp #12')).toBeInTheDocument();
  });
});
