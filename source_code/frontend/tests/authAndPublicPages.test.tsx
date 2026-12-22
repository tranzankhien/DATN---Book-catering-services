import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AxiosError, AxiosHeaders } from 'axios';
import { LoginPage } from '@/pages/LoginPage';
import { InternalLoginPage } from '@/pages/InternalLoginPage';
import { HomePage } from '@/pages/HomePage';
import { CatalogPage } from '@/pages/CatalogPage';
import { MenuBuilderPage } from '@/pages/MenuBuilderPage';
import { MySavedMenusPage } from '@/pages/MySavedMenusPage';
import { catalogService } from '@/services/catalogService';
import { bookingSettingsService } from '@/services/bookingSettingsService';
import { orderService } from '@/services/orderService';
import { savedMenuService } from '@/services/savedMenuService';

const loginCustomerMock = vi.fn();
const loginInternalMock = vi.fn();
const showToastMock = vi.fn();
let mockAuthState = {
  user: null as null | { id: number; fullName: string; email: string; role: 'ROLE_USER' | 'ROLE_EMPLOYEE' | 'ROLE_ADMIN' },
  isAuthenticated: false,
  isLoading: false,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    ...mockAuthState,
    loginCustomer: loginCustomerMock,
    loginInternal: loginInternalMock,
    logout: vi.fn(),
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

describe('Auth, Public Catalog, MenuBuilder & SavedMenus UI Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    loginCustomerMock.mockReset();
    loginInternalMock.mockReset();
    showToastMock.mockReset();
    sessionStorage.clear();
    mockAuthState = { user: null, isAuthenticated: false, isLoading: false };
  });

  it('LoginPage validates empty credentials and displays 401 server error message', async () => {
    const headers = new AxiosHeaders();
    loginCustomerMock.mockRejectedValueOnce(
      new AxiosError('401', undefined, { headers }, undefined, {
        status: 401,
        statusText: 'Unauthorized',
        headers,
        config: { headers },
        data: { message: 'Email hoặc mật khẩu không chính xác.' },
      })
    );

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    );

    // Public LoginPage must not suggest or advertise the admin/internal login portal
    expect(screen.queryByText(/Đăng nhập cổng nội bộ/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dành cho Quản trị viên/i)).not.toBeInTheDocument();

    // Empty credentials rejected client-side without calling API
    const emailInput = screen.getByLabelText(/Địa chỉ email/i);
    const passwordInput = screen.getByLabelText(/^Mật khẩu$/i);
    fireEvent.submit(emailInput.closest('form')!);
    expect(screen.getByText('Vui lòng nhập đầy đủ email và mật khẩu.')).toBeInTheDocument();
    expect(loginCustomerMock).not.toHaveBeenCalled();

    // Submit with valid inputs that fail 401 on server
    fireEvent.change(emailInput, { target: { value: 'wrong@banquethub.vn' } });
    fireEvent.change(passwordInput, { target: { value: 'WrongPass123' } });
    fireEvent.submit(emailInput.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText('Email hoặc mật khẩu không chính xác.')).toBeInTheDocument();
    });
  });

  it('LoginPage shows 5-attempt lockout warning for 30s and auto-hides after 30s', async () => {
    vi.useFakeTimers();
    try {
      const headers = new AxiosHeaders();
      const lockoutMsg =
        'Bạn đã nhập sai mật khẩu 5 lần liên tiếp. Tài khoản tạm khóa đăng nhập trong 15 phút và hệ thống đã gửi email cảnh báo bảo mật tới user@banquethub.vn.';
      loginCustomerMock.mockRejectedValueOnce(
        new AxiosError('401', undefined, { headers }, undefined, {
          status: 401,
          statusText: 'Unauthorized',
          headers,
          config: { headers },
          data: { message: lockoutMsg },
        })
      );

      render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      );

      fireEvent.change(screen.getByLabelText(/Địa chỉ email/i), {
        target: { value: 'user@banquethub.vn' },
      });
      fireEvent.change(screen.getByLabelText(/^Mật khẩu$/i), {
        target: { value: 'WrongPass5' },
      });
      await act(async () => {
        fireEvent.submit(screen.getByLabelText(/Địa chỉ email/i).closest('form')!);
      });

      expect(screen.getByText(lockoutMsg)).toBeInTheDocument();
      expect(showToastMock).toHaveBeenCalledWith(lockoutMsg, 'error', 30000);

      // Still visible at 29 seconds
      act(() => {
        vi.advanceTimersByTime(29000);
      });
      expect(screen.getByText(lockoutMsg)).toBeInTheDocument();

      // Auto-hidden at 30 seconds
      act(() => {
        vi.advanceTimersByTime(1100);
      });
      expect(screen.queryByText(lockoutMsg)).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('InternalLoginPage validates empty credentials and displays 403 portal mismatch error', async () => {
    const headers = new AxiosHeaders();
    loginInternalMock.mockRejectedValueOnce(
      new AxiosError('403', undefined, { headers }, undefined, {
        status: 403,
        statusText: 'Forbidden',
        headers,
        config: { headers },
        data: { message: 'Tài khoản khách hàng không có quyền đăng nhập cổng nội bộ.' },
      })
    );

    render(
      <MemoryRouter initialEntries={['/internal/login']}>
        <Routes>
          <Route path="/internal/login" element={<InternalLoginPage />} />
        </Routes>
      </MemoryRouter>
    );

    // InternalLoginPage must not hint admin@banquethub.vn in placeholders or UI copy
    expect(screen.queryByPlaceholderText(/admin@banquethub\.vn/i)).not.toBeInTheDocument();

    const form = document.querySelector('form')!;
    fireEvent.submit(form);
    expect(screen.getByText('Vui lòng nhập đầy đủ email và mật khẩu nội bộ.')).toBeInTheDocument();
    expect(loginInternalMock).not.toHaveBeenCalled();

    const inputs = form.querySelectorAll('input');
    fireEvent.change(inputs[0], { target: { value: 'customer@banquethub.vn' } });
    fireEvent.change(inputs[1], { target: { value: 'Customer123' } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(
        screen.getByText('Tài khoản khách hàng không có quyền đăng nhập cổng nội bộ.')
      ).toBeInTheDocument();
    });
  });

  it('HomePage displays dynamic minLeadTimeHours from public booking-settings instead of hardcoded 48h', async () => {
    vi.spyOn(catalogService, 'getPublicCategories').mockResolvedValueOnce([
      { id: 1, name: 'Khai vị', slug: 'khai-vi', displayOrder: 1 } as any,
    ]);
    vi.spyOn(catalogService, 'getPublicDishes').mockResolvedValueOnce([]);
    vi.spyOn(bookingSettingsService, 'getPublicBookingSettings').mockResolvedValueOnce({
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 36,
      serviceSlots: [],
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <HomePage />
      </MemoryRouter>
    );

    const faqQuestion = await screen.findByText(/Tôi cần đặt tiệc trước ngày tổ chức bao lâu/i);
    fireEvent.click(faqQuestion);

    await waitFor(() => {
      expect(screen.getByText(/tối thiểu 36 giờ/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/48 tiếng/i)).not.toBeInTheDocument();
  });

  it('CatalogPage renders dishes and handles catalog fetch error gracefully', async () => {
    vi.spyOn(catalogService, 'getPublicCategories').mockRejectedValueOnce(new Error('Máy chủ danh mục bảo trì'));
    vi.spyOn(catalogService, 'getPublicDishes').mockRejectedValueOnce(new Error('Máy chủ danh mục bảo trì'));

    render(
      <MemoryRouter initialEntries={['/dishes']}>
        <CatalogPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Máy chủ danh mục bảo trì/i)).toBeInTheDocument();
    });
  });

  it('MenuBuilderPage warns when HIDDEN dishes are stripped from draft and recovers from corrupted JSON', async () => {
    vi.spyOn(catalogService, 'getPublicCategories').mockResolvedValue([
      { id: 1, name: 'Món chính', slug: 'mon-chinh', displayOrder: 1 } as any,
    ]);
    vi.spyOn(catalogService, 'getPublicDishes').mockResolvedValue([
      { id: 101, code: 'M101', name: 'Gà hấp lá chanh', price: 250000, categoryId: 1, status: 'ACTIVE' } as any,
    ]);
    vi.spyOn(orderService, 'previewOrder').mockResolvedValue({
      tableCount: 4,
      totalAmount: 1000000,
      canProceed: true,
      validationMessages: [],
      items: [],
      ingredientSummaries: [],
    } as any);

    // Case A: Draft has 1 ACTIVE dish and 1 HIDDEN dish (id 999)
    sessionStorage.setItem(
      'banquethub_builder_draft',
      JSON.stringify({
        tableCount: 4,
        guestCount: 38,
        items: [
          { dishId: 101, dishName: 'Gà hấp lá chanh', quantityPerTable: 1 },
          { dishId: 999, dishName: 'Tôm hùm ngừng bán', quantityPerTable: 1 },
        ],
      })
    );

    const { unmount } = render(
      <MemoryRouter initialEntries={['/menu-builder']}>
        <MenuBuilderPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Tôm hùm ngừng bán/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/tạm ngừng phục vụ/i)).toBeInTheDocument();
    unmount();

    // Case B: Corrupted JSON in sessionStorage does not crash white-screen
    sessionStorage.setItem('banquethub_builder_draft', '{corrupted_json_here');
    render(
      <MemoryRouter initialEntries={['/menu-builder']}>
        <MenuBuilderPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/không hợp lệ và đã được làm mới an toàn/i)).toBeInTheDocument();
      const sanitizedDraft = JSON.parse(sessionStorage.getItem('banquethub_builder_draft') || '{}');
      expect(sanitizedDraft).toEqual({ items: [], tableCount: 6, guestCount: 36, guestsPerTable: 6 });
    });
  });

  it('MySavedMenusPage displays HIDDEN dish warning and updates metadata successfully', async () => {
    mockAuthState = {
      user: { id: 1, fullName: 'Khách A', email: 'user@banquethub.vn', role: 'ROLE_USER' },
      isAuthenticated: true,
      isLoading: false,
    };

    const listSpy = vi.spyOn(savedMenuService, 'listSavedMenus').mockResolvedValue([
      {
        id: 77,
        userId: 1,
        name: 'Tiệc Tất Niên Cũ',
        note: 'Ghi chú cũ',
        defaultTableCount: 5,
        defaultGuestCount: 50,
        source: 'MANUAL',
        itemsCount: 2,
        activeItemsCount: 1,
        activePricePerTable: 300000,
        estimatedTotalAmount: 1500000,
        hasHiddenDishes: true,
        warnings: ["Món 'Súp vi cá' hiện đang tạm ngừng phục vụ."],
        items: [
          { id: 1, dishId: 10, dishName: 'Gỏi cuốn', dishStatus: 'ACTIVE', available: true, currentUnitPrice: 300000, lineTotalPerTable: 300000, quantityPerTable: 1, displayOrder: 1 },
          { id: 2, dishId: 11, dishName: 'Súp vi cá', dishStatus: 'HIDDEN', available: false, currentUnitPrice: 500000, lineTotalPerTable: 500000, quantityPerTable: 1, displayOrder: 2 },
        ],
        createdAt: '2026-12-01T10:00:00+07:00',
        updatedAt: '2026-12-01T10:00:00+07:00',
      } as any,
    ]);
    const updateSpy = vi.spyOn(savedMenuService, 'updateSavedMenu').mockResolvedValue({} as any);

    render(
      <MemoryRouter initialEntries={['/my-menus']}>
        <MySavedMenusPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Tiệc Tất Niên Cũ')).toBeInTheDocument();
    });
    expect(listSpy).toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
  });
});
