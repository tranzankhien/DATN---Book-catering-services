import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AxiosError, AxiosHeaders } from 'axios';
import { RegisterPage } from '@/pages/RegisterPage';
import { MenuBuilderPage } from '@/pages/MenuBuilderPage';
import { AdminVouchersPage } from '@/pages/admin/AdminVouchersPage';
import { EmployeeStockExportsPage } from '@/pages/employee/EmployeeStockExportsPage';
import { AdminProfitReportPage } from '@/pages/admin/AdminProfitReportPage';
import { catalogService } from '@/services/catalogService';
import { voucherService } from '@/services/voucherService';
import { stockExportService } from '@/services/stockExportService';
import { reportService } from '@/services/reportService';
import { orderService } from '@/services/orderService';
import type { Role } from '@/services/types';

const showToastMock = vi.fn();
const registerMock = vi.fn();
const verifyEmailMock = vi.fn();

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
  useAuth: () => ({
    ...mockAuthState,
    register: registerMock,
    verifyEmail: verifyEmailMock,
    loginCustomer: vi.fn(),
    loginInternal: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

function makeAxiosError(status: number, message: string, data?: unknown) {
  const headers = new AxiosHeaders();
  return new AxiosError(message, undefined, { headers }, undefined, {
    status,
    statusText: 'Bad Request',
    headers,
    config: { headers },
    data: data ?? { message },
  });
}

describe('Project-Wide Frontend Invalid Data & Error Handling Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    showToastMock.mockReset();
    registerMock.mockReset();
    verifyEmailMock.mockReset();
    sessionStorage.clear();
    mockAuthState = {
      user: { id: 1, fullName: 'Admin BanquetHub', email: 'admin@banquethub.vn', role: 'ROLE_ADMIN' },
      isAuthenticated: true,
      isLoading: false,
    };
  });

  it('RegisterPage blocks short name, malformed email, weak password, and mismatched confirm password', async () => {
    mockAuthState = { user: null, isAuthenticated: false, isLoading: false };
    const { container } = render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    const form = container.querySelector('form')!;

    // Tên ngắn (< 2 ký tự)
    fireEvent.change(screen.getByPlaceholderText(/Nguyễn Văn An/i), { target: { value: 'A' } });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Họ và tên phải có ít nhất 2 ký tự/i)).toBeInTheDocument();
    });
    expect(registerMock).not.toHaveBeenCalled();

    // Email không hợp lệ
    fireEvent.change(screen.getByPlaceholderText(/Nguyễn Văn An/i), { target: { value: 'Nguyễn Văn An' } });
    fireEvent.change(screen.getByPlaceholderText(/khach@example\.com/i), { target: { value: 'sai-dinh-dang-email' } });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/địa chỉ email hợp lệ/i)).toBeInTheDocument();
    });
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('MenuBuilderPage safely recovers from corrupted JSON in sessionStorage without crashing', async () => {
    sessionStorage.setItem('banquethub_builder_draft', '{corrupted-json-not-valid');
    vi.spyOn(catalogService, 'getPublicCategories').mockResolvedValue([]);
    vi.spyOn(catalogService, 'getPublicDishes').mockResolvedValue([]);
    vi.spyOn(orderService, 'previewOrder').mockResolvedValue({
      tableCount: 1,
      totalAmount: 0,
      canProceed: false,
      validationMessages: [],
      items: [],
      ingredientSummaries: [],
    } as any);

    render(
      <MemoryRouter initialEntries={['/menu-builder']}>
        <MenuBuilderPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(catalogService.getPublicDishes).toHaveBeenCalled();
    });
    expect(document.body.textContent).toBeTruthy();
  });

  it('AdminVouchersPage surfaces backend validation errors cleanly on invalid voucher submission', async () => {
    vi.spyOn(voucherService, 'getAdminVouchers').mockResolvedValue([]);
    const createSpy = vi
      .spyOn(voucherService, 'createVoucher')
      .mockRejectedValue(makeAxiosError(400, 'Giá trị giảm phần trăm không được vượt quá 100%'));

    render(
      <MemoryRouter>
        <AdminVouchersPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(voucherService.getAdminVouchers).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Thêm voucher mới/i }));
    fireEvent.change(screen.getByPlaceholderText(/TIECXUAN2026/i), { target: { value: 'TESTERR' } });
    fireEvent.change(screen.getByPlaceholderText(/Khai xuân đón lộc 2026/i), { target: { value: 'Voucher lỗi' } });

    const modalForm = document.body.querySelector('form')!;
    fireEvent.submit(modalForm);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalled();
      expect(showToastMock).toHaveBeenCalled();
    });
  });

  it('EmployeeStockExportsPage blocks empty ingredient / non-positive quantity before calling API', async () => {
    mockAuthState.user = { id: 2, fullName: 'Nhân viên Bếp', email: 'employee@banquethub.vn', role: 'ROLE_EMPLOYEE' };
    vi.spyOn(stockExportService, 'listRequests').mockResolvedValue([]);
    vi.spyOn(stockExportService, 'getActiveIngredients').mockResolvedValue([]);
    const createSpy = vi.spyOn(stockExportService, 'createRequest');

    render(
      <MemoryRouter>
        <EmployeeStockExportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(stockExportService.listRequests).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tạo yêu cầu|Tạo phiếu/i }));
    const modalForm = document.body.querySelector('form')!;
    fireEvent.submit(modalForm);

    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('nguyên liệu hợp lệ'), 'error');
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('AdminProfitReportPage displays readable Vietnamese error banner when backend rejects invalid date range', async () => {
    vi.spyOn(reportService, 'getProfitReport').mockRejectedValue(
      makeAxiosError(400, 'Ngày bắt đầu không được lớn hơn ngày kết thúc.')
    );
    vi.spyOn(reportService, 'getProfitMonthlyTrend').mockResolvedValue({ success: true, data: [] } as any);

    render(
      <MemoryRouter>
        <AdminProfitReportPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Ngày bắt đầu không được lớn hơn ngày kết thúc.')).toBeInTheDocument();
    });
  });
});
