import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { UserProfilePage } from '@/pages/UserProfilePage';
import { AiMenuPage } from '@/pages/AiMenuPage';
import { MyVouchersPage } from '@/pages/MyVouchersPage';
import { MySavedMenusPage } from '@/pages/MySavedMenusPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { HomePage } from '@/pages/HomePage';
import { PublicLayout } from '@/layouts/PublicLayout';
import { AdminVouchersPage } from '@/pages/admin/AdminVouchersPage';
import { ChatbotWidget } from '@/components/chatbot/ChatbotWidget';
import { extractAiMenuParameters, parseVietnameseNumber } from '@/utils/aiMenuParser';
import { userService } from '@/services/userService';
import { aiMenuService } from '@/services/aiMenuService';
import { savedMenuService } from '@/services/savedMenuService';
import { voucherService } from '@/services/voucherService';
import { chatbotService } from '@/services/chatbotService';
import { orderService } from '@/services/orderService';
import { catalogService } from '@/services/catalogService';
import { bookingSettingsService } from '@/services/bookingSettingsService';
import type { Role } from '@/services/types';

const showToastMock = vi.fn();
const refreshProfileMock = vi.fn();

let mockAuthState: {
  user: null | {
    id: number;
    fullName: string;
    email: string;
    phone?: string;
    role: Role;
    createdAt?: string;
  };
  isAuthenticated: boolean;
  isLoading: boolean;
} = {
  user: {
    id: 10,
    fullName: 'Nguyễn Minh Khách',
    email: 'customer@banquethub.vn',
    phone: '0912345678',
    role: 'ROLE_USER',
    createdAt: '2026-12-01T08:00:00+07:00',
  },
  isAuthenticated: true,
  isLoading: false,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    ...mockAuthState,
    refreshProfile: refreshProfileMock,
    loginCustomer: vi.fn(),
    loginInternal: vi.fn(),
    logout: vi.fn(),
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

describe('Strict Comprehensive Frontend Audit Suite (Batch 4)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    showToastMock.mockReset();
    refreshProfileMock.mockReset();
    sessionStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
    mockAuthState = {
      user: {
        id: 10,
        fullName: 'Nguyễn Minh Khách',
        email: 'customer@banquethub.vn',
        phone: '0912345678',
        role: 'ROLE_USER',
        createdAt: '2026-12-01T08:00:00+07:00',
      },
      isAuthenticated: true,
      isLoading: false,
    };
  });

  it('1. UserProfilePage blocks 9-digit phone & whitespace-padded passwords, and submits valid profile + password changes', async () => {
    const updateProfileSpy = vi.spyOn(userService, 'updateProfile').mockResolvedValue({
      id: 10,
      fullName: 'Nguyễn Minh Khách Mới',
      email: 'customer@banquethub.vn',
      phone: '0987654321',
      role: 'ROLE_USER',
      active: true,
    } as any);
    const changePasswordSpy = vi.spyOn(userService, 'changePassword').mockResolvedValue();

    render(
      <MemoryRouter>
        <UserProfilePage />
      </MemoryRouter>
    );

    // 1) 9-digit phone ("091234567") must be rejected client-side
    const phoneInput = screen.getByPlaceholderText(/0901234567/i);
    fireEvent.change(phoneInput, { target: { value: '091234567' } });
    fireEvent.submit(phoneInput.closest('form')!);

    expect(updateProfileSpy).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('10-11 số'), 'error');

    // Valid 10-digit phone succeeds and refreshes profile
    fireEvent.change(phoneInput, { target: { value: '0987654321' } });
    fireEvent.submit(phoneInput.closest('form')!);

    await waitFor(() => {
      expect(updateProfileSpy).toHaveBeenCalledWith({
        fullName: 'Nguyễn Minh Khách',
        phone: '0987654321',
      });
      expect(refreshProfileMock).toHaveBeenCalled();
    });

    // 2) Switch to Security tab & verify whitespace-padded password ("      a") is blocked
    fireEvent.click(screen.getByRole('button', { name: /Bảo mật & Đổi mật khẩu/i }));
    const curPwdInput = screen.getByPlaceholderText(/Nhập mật khẩu hiện đang dùng/i);
    const newPwdInput = screen.getByPlaceholderText(/Tối thiểu 6 ký tự/i);
    const confirmPwdInput = screen.getByPlaceholderText(/Nhập lại mật khẩu mới vừa gõ/i);

    fireEvent.change(curPwdInput, { target: { value: 'OldPass@123' } });
    fireEvent.change(newPwdInput, { target: { value: '      a' } });
    fireEvent.change(confirmPwdInput, { target: { value: '      a' } });
    fireEvent.submit(curPwdInput.closest('form')!);

    expect(changePasswordSpy).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith(
      expect.stringContaining('không chứa khoảng trắng'),
      'error'
    );

    // Same password as current -> blocked
    fireEvent.change(newPwdInput, { target: { value: 'OldPass@123' } });
    fireEvent.change(confirmPwdInput, { target: { value: 'OldPass@123' } });
    fireEvent.submit(curPwdInput.closest('form')!);
    expect(changePasswordSpy).not.toHaveBeenCalled();

    // Valid new password -> calls changePassword API
    fireEvent.change(newPwdInput, { target: { value: 'NewStrong@456' } });
    fireEvent.change(confirmPwdInput, { target: { value: 'NewStrong@456' } });
    fireEvent.submit(curPwdInput.closest('form')!);

    await waitFor(() => {
      expect(changePasswordSpy).toHaveBeenCalledWith({
        currentPassword: 'OldPass@123',
        newPassword: 'NewStrong@456',
        confirmPassword: 'NewStrong@456',
      });
    });
  });

  it('1b. UserProfilePage enforces 2-step Email OTP verification for ROLE_ADMIN password changes', async () => {
    mockAuthState = {
      user: {
        id: 1,
        fullName: 'Quản trị viên Hệ thống',
        email: 'admin@banquethub.vn',
        phone: '0901234567',
        role: 'ROLE_ADMIN',
        createdAt: '2026-12-01T08:00:00+07:00',
      },
      isAuthenticated: true,
      isLoading: false,
    };

    const requestOtpSpy = vi.spyOn(userService, 'requestChangePasswordOtp').mockResolvedValue({
      email: 'admin@banquethub.vn',
      expiresInMinutes: 15,
    });
    const changePasswordSpy = vi.spyOn(userService, 'changePassword').mockResolvedValue();

    render(
      <MemoryRouter>
        <UserProfilePage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Bảo mật & Đổi mật khẩu/i }));
    expect(screen.getByText(/Bảo mật 2 lớp qua Email OTP/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Nhập mật khẩu hiện đang dùng/i), {
      target: { value: 'Admin@123' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Tối thiểu 6 ký tự/i), {
      target: { value: 'AdminStrong@456' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Nhập lại mật khẩu mới vừa gõ/i), {
      target: { value: 'AdminStrong@456' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Gửi mã OTP qua email/i }));

    await waitFor(() => {
      expect(requestOtpSpy).toHaveBeenCalledWith('Admin@123');
      expect(screen.getByPlaceholderText(/Nhập 6 chữ số OTP/i)).toBeInTheDocument();
    });
    expect(changePasswordSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText(/Nhập 6 chữ số OTP/i), {
      target: { value: '654321' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận OTP & Cập nhật/i }));

    await waitFor(() => {
      expect(changePasswordSpy).toHaveBeenCalledWith({
        currentPassword: 'Admin@123',
        newPassword: 'AdminStrong@456',
        confirmPassword: 'AdminStrong@456',
        otpCode: '654321',
      });
    });
  });

  it('2. AiMenuPage extracts NLP fields, persists defaultGuestsPerTable=10 when saving Table-10 AI menu, and exports draft to MenuBuilder', async () => {
    const recSpy = vi.spyOn(aiMenuService, 'getRecommendations').mockResolvedValue({
      requestId: 'req-ai-1',
      source: 'RULE_BASED',
      message: 'OK',
      generatedAt: '2026-12-14T10:00:00+07:00',
      suggestions: [
        {
          name: 'Set Cưới Hoàng Gia Bàn 10',
          reason: 'Phối vị sang trọng cho 8 bàn 10 khách',
          tableCount: 8,
          totalPerTable: 2400000,
          totalOrderAmount: 19200000,
          budgetStatus: 'WITHIN_BUDGET',
          availabilityStatus: 'AVAILABLE',
          items: [
            {
              dishId: 55,
              dishCode: 'D55',
              dishName: 'Bò Lúc Lắc Hạt Điều',
              categoryName: 'Món chính',
              unitPrice: 400000,
              quantityPerTable: 1,
              lineTotal: 400000,
            },
          ],
        },
      ],
    } as any);

    const saveMenuSpy = vi.spyOn(savedMenuService, 'createSavedMenu').mockResolvedValue({
      id: 901,
      name: 'Set Cưới Hoàng Gia Bàn 10',
    } as any);

    render(
      <MemoryRouter initialEntries={['/ai-menu']}>
        <Routes>
          <Route path="/ai-menu" element={<AiMenuPage />} />
          <Route path="/menu-builder" element={<div>ĐÃ SANG BÀN PHỐI MÓN</div>} />
        </Routes>
      </MemoryRouter>
    );

    const textarea = document.querySelector('textarea')!;
    expect(textarea).toBeTruthy();

    fireEvent.change(textarea, {
      target: {
        value: 'Tiệc cưới 8 bàn, mỗi bàn 10 người, ngân sách 2tr5/bàn, dị ứng tôm và đậu phộng',
      },
    });

    // Allergen chips rendered; click remove on "đậu phộng"
    expect(screen.getByText('Tránh tôm')).toBeInTheDocument();
    expect(screen.getByText('Tránh đậu phộng')).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('Bỏ loại trừ đậu phộng'));
    expect(screen.queryByText('Tránh đậu phộng')).not.toBeInTheDocument();

    // Submit AI recommendation request
    fireEvent.submit(textarea.closest('form')!);

    await waitFor(() => {
      expect(recSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          tableCount: 8,
          guestsPerTable: 10,
          budgetAmount: 2500000,
          budgetType: 'PER_TABLE',
          excludedIngredients: 'tôm',
        })
      );
    });

    expect(await screen.findByText('Set Cưới Hoàng Gia Bàn 10')).toBeInTheDocument();

    // Save AI menu -> MUST include defaultGuestsPerTable: 10 and defaultGuestCount: 80!
    fireEvent.click(screen.getByRole('button', { name: /Lưu vào thực đơn của tôi/i }));
    const saveModalBtn = await screen.findByRole('button', { name: /^Lưu thực đơn$/i });
    fireEvent.submit(saveModalBtn.closest('form')!);

    await waitFor(() => {
      expect(saveMenuSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Set Cưới Hoàng Gia Bàn 10',
          defaultTableCount: 8,
          defaultGuestsPerTable: 10,
          defaultGuestCount: 80,
          source: 'AI_RECOMMENDATION',
        })
      );
    });

    // Click "Chọn thực đơn này & Tùy biến" -> saves draft with guestsPerTable: 10 & navigates
    fireEvent.click(screen.getByRole('button', { name: /Chọn thực đơn này & Tùy biến/i }));
    expect(await screen.findByText('ĐÃ SANG BÀN PHỐI MÓN')).toBeInTheDocument();
    const draft = JSON.parse(sessionStorage.getItem('banquethub_builder_draft') || '{}');
    expect(draft.tableCount).toBe(8);
    expect(draft.guestsPerTable).toBe(10);
    expect(draft.guestCount).toBe(80);
  });

  it('3. ChatbotWidget uses Table-6/10 welcome copy, loads Table-6 draft matching quoted price, and handles API fallback', async () => {
    vi.spyOn(chatbotService, 'sendMessage')
      .mockResolvedValueOnce({
        reply: 'Dạ em gợi ý **Set Tinh Hoa** chuẩn 6 khách/bàn cho anh/chị ạ!',
        suggestedQuestions: ['⏱️ Giữ kho 15 phút là sao?'],
        suggestedMenu: {
          name: 'Set Tinh Hoa Tư Vấn',
          totalPrice: 1200000,
          dishes: [
            { id: 21, code: 'D21', name: 'Gỏi Hải Sản', category: 'Khai vị', price: 200000 },
          ],
        },
      } as any)
      .mockRejectedValueOnce(new Error('Gateway timeout'));

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <div>
                <div>TRANG CHỦ</div>
                <ChatbotWidget />
              </div>
            }
          />
          <Route path="/menu-builder" element={<div>BUILDER TỪ CHATBOT</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Open ChatbotWidget via floating trigger button
    fireEvent.click(screen.getByLabelText('BanquetHub Tư vấn trực tuyến'));

    // Welcome message must mention "Bàn 6 hoặc 10 khách", NOT hardcoded "1 bàn = 10 khách"
    expect(await screen.findByText(/Bàn 6 hoặc 10 khách/i)).toBeInTheDocument();
    expect(screen.queryByText(/1 bàn = 10 khách/i)).not.toBeInTheDocument();

    // Send first query -> receives suggestedMenu
    const chatInput = screen.getByPlaceholderText(/Hỏi về món ăn, ngân sách, hợp đồng/i);
    fireEvent.change(chatInput, { target: { value: 'Gợi ý set tiệc gia đình' } });
    fireEvent.submit(chatInput.closest('form')!);

    expect(await screen.findByText('Set Tinh Hoa Tư Vấn')).toBeInTheDocument();

    // Send second query -> triggers error fallback mentioning hotline 1900 8899
    fireEvent.change(chatInput, { target: { value: 'Thử lỗi mạng' } });
    fireEvent.submit(chatInput.closest('form')!);
    expect(await screen.findByText(/1900 8899/)).toBeInTheDocument();

    // Load suggestedMenu into MenuBuilder -> draft must use guestsPerTable: 6 (36 guests) matching quoted Table-6 price!
    const loadBtn = screen.getByRole('button', { name: /Nạp vào Bàn Phối Món/i });
    fireEvent.click(loadBtn);

    expect(await screen.findByText('BUILDER TỪ CHATBOT')).toBeInTheDocument();
    const draft = JSON.parse(sessionStorage.getItem('banquethub_builder_draft') || '{}');
    expect(draft.guestsPerTable).toBe(6);
    expect(draft.guestCount).toBe(36);
    expect(draft.items).toEqual([{ dishId: 21, quantityPerTable: 1 }]);
  });

  it('4. MyVouchersPage & AdminVouchersPage validate percentage cap (>100%), copy codes, and switch usage history', async () => {
    vi.spyOn(voucherService, 'getAvailableVouchers').mockResolvedValue([
      {
        id: 1,
        code: 'BANQUET200K',
        name: 'Ưu đãi tiệc cuối năm',
        discountType: 'FIXED',
        discountValue: 200000,
        minOrderAmount: 3000000,
        usageLimit: 10,
        usedCount: 4,
        limitPerUser: 1,
        usedByCurrentUser: 0,
        usable: true,
        estimatedDiscount: 200000,
      } as any,
    ]);
    vi.spyOn(voucherService, 'getMyVoucherUsages').mockResolvedValue([
      {
        id: 7,
        voucherCode: 'BANQUET200K',
        voucherName: 'Ưu đãi tiệc cuối năm',
        orderId: 500,
        orderCode: 'ORD-20261214-0500',
        orderStatus: 'PAID',
        orderTotalAmount: 4800000,
        discountAmount: 200000,
        usedAt: '2026-12-14T09:00:00+07:00',
      },
    ]);

    const { unmount } = render(
      <MemoryRouter>
        <MyVouchersPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('BANQUET200K')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sao chép mã/i }));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('BANQUET200K');

    // Switch to usage history tab
    fireEvent.click(screen.getByRole('button', { name: /Lịch sử đã sử dụng/i }));
    expect(await screen.findByText(/ORD-20261214-0500/)).toBeInTheDocument();
    unmount();

    // AdminVouchersPage: blocks PERCENTAGE > 100% client-side
    mockAuthState.user = {
      id: 1,
      fullName: 'Admin',
      email: 'admin@banquethub.vn',
      role: 'ROLE_ADMIN',
    };
    vi.spyOn(voucherService, 'getAdminVouchers').mockResolvedValue([]);
    const createVoucherSpy = vi.spyOn(voucherService, 'createVoucher').mockResolvedValue({} as any);

    render(
      <MemoryRouter>
        <AdminVouchersPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(voucherService.getAdminVouchers).toHaveBeenCalled());
    const openCreateBtns = screen.getAllByRole('button', { name: /Thêm voucher mới/i });
    fireEvent.click(openCreateBtns[0]);

    const codeInput = await screen.findByPlaceholderText(/VD: TIECXUAN2026/i);
    fireEvent.change(codeInput, { target: { value: 'OVER100' } });

    const nameInput = screen.getByPlaceholderText(/VD: Khai xuân đón lộc 2026/i);
    fireEvent.change(nameInput, { target: { value: 'Giảm quá 100%' } });

    // Switch discountType select inside modal to PERCENTAGE and set value = 150
    const selects = Array.from(document.querySelectorAll('select')) as HTMLSelectElement[];
    const modalTypeSelect = selects[selects.length - 1];
    fireEvent.change(modalTypeSelect, { target: { value: 'PERCENTAGE' } });

    const numInputs = Array.from(document.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    fireEvent.change(numInputs[0], { target: { value: '150' } });

    fireEvent.submit(codeInput.closest('form')!);
    expect(createVoucherSpy).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('100%'), 'error');
  });

  it('5. MySavedMenusPage computes Table-6 vs Table-10 fallback guests accurately and disables checkout when 0 active dishes remain', async () => {
    vi.spyOn(savedMenuService, 'listSavedMenus').mockResolvedValue([
      {
        id: 11,
        userId: 10,
        name: 'Thực đơn Bàn 6 Chuẩn',
        note: 'Gia đình ấm cúng',
        defaultTableCount: 5,
        defaultGuestCount: 0,
        defaultGuestsPerTable: 6,
        source: 'MANUAL',
        itemsCount: 1,
        activeItemsCount: 0,
        activePricePerTable: 0,
        estimatedTotalAmount: 0,
        hasHiddenDishes: true,
        warnings: ["Món 'Cua Hoàng Đế' hiện đang tạm ngừng phục vụ."],
        items: [
          {
            id: 1,
            dishId: 99,
            dishCode: 'D99',
            dishName: 'Cua Hoàng Đế',
            dishStatus: 'HIDDEN',
            currentUnitPrice: 900000,
            quantityPerTable: 1,
            lineTotalPerTable: 900000,
            available: false,
            displayOrder: 1,
          },
        ],
        createdAt: '2026-12-10T10:00:00+07:00',
        updatedAt: '2026-12-10T10:00:00+07:00',
      } as any,
    ]);

    render(
      <MemoryRouter>
        <MySavedMenusPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Thực đơn Bàn 6 Chuẩn')).toBeInTheDocument();
    // Fallback for 5 tables of Table-6 when defaultGuestCount is missing/0 must be 30 khách (5 * 6), NOT 50 khách!
    expect(screen.getByText(/Dự kiến 5 bàn \(30 khách\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Có món ăn hiện đang tạm ngừng phục vụ/i)).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /Đặt tiệc ngay/i });
    expect(bookBtn).toBeDisabled();
  });

  it('6. aiMenuParser unit boundaries: shorthand VND, negative guard, per-person scaling, and exclusion-safe preferences', () => {
    expect(parseVietnameseNumber('1tr5')).toBe(1_500_000);
    expect(parseVietnameseNumber('850', 'nghìn')).toBe(850_000);
    expect(parseVietnameseNumber('-2tr')).toBeNull();

    // Per-person budget with total guests -> scales to TOTAL_ORDER
    const perPersonTotal = extractAiMenuParameters(
      'Liên hoan công ty cho 50 khách, chi phí 300k/người, không thích tôm, tránh cua, thích món nướng'
    );
    expect(perPersonTotal.eventType).toBe('Liên hoan công ty');
    expect(perPersonTotal.totalGuests).toBe(50);
    expect(perPersonTotal.perPersonBudget).toBe(300_000);
    expect(perPersonTotal.budgetAmount).toBe(15_000_000);
    expect(perPersonTotal.budgetType).toBe('TOTAL_ORDER');
    expect(perPersonTotal.excludedIngredients).toBe('tôm, cua');
    // "thích" inside "không thích tôm" must NOT leak into preferences!
    expect(perPersonTotal.preferences).toBe('món nướng');
  });

  it('7. CheckoutPage voucher flow: rejects invalid voucher, calculates discounted total, auto-strips voucher when below minOrder, and refreshes idempotencyKey when voucherCode changes', async () => {
    sessionStorage.setItem(
      'banquethub_builder_draft',
      JSON.stringify({
        tableCount: 4,
        guestsPerTable: 6,
        guestCount: 24,
        items: [{ dishId: 501, quantityPerTable: 1 }],
      })
    );

    vi.spyOn(bookingSettingsService, 'getPublicBookingSettings').mockResolvedValue({
      minLeadTimeHours: 24,
      maxAdvanceBookingDays: 90,
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      table10PortionIncreasePercent: 60,
      table10PriceIncreasePercent: 60,
      serviceSlots: [
        { code: 'MORNING', name: 'Ca Sáng', startTime: '07:30', endTime: '14:00', enabled: true },
        { code: 'EVENING', name: 'Ca Tối', startTime: '16:00', endTime: '21:30', enabled: true },
      ],
    } as any);

    vi.spyOn(bookingSettingsService, 'getBookingAvailability').mockImplementation(async (dateStr: string) => ({
      date: dateStr,
      dateFull: false,
      minLeadTimeHours: 24,
      maxAdvanceBookingDays: 90,
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      slots: [
        { code: 'MORNING', name: 'Ca Sáng', startTime: '07:30', endTime: '14:00', enabled: true, full: false },
        { code: 'EVENING', name: 'Ca Tối', startTime: '16:00', endTime: '21:30', enabled: true, full: false },
      ],
    } as any));

    vi.spyOn(orderService, 'previewOrder').mockImplementation(async (req: any) => {
      const tables = req.tableCount || 4;
      const unitPrice = 500_000;
      return {
        tableCount: tables,
        guestsPerTable: req.guestsPerTable || 6,
        pricePerTable: unitPrice,
        totalAmount: tables * unitPrice,
        canProceed: true,
        validationMessages: [],
        items: [
          {
            dishId: 501,
            dishCode: 'D501',
            dishName: 'Tôm Hùm Bỏ Lò Phô Mai',
            unitPrice,
            quantityPerTable: 1,
            totalQuantity: tables,
            lineTotal: tables * unitPrice,
          },
        ],
        ingredientDemands: [],
      } as any;
    });

    const applySpy = vi.spyOn(voucherService, 'applyVoucher').mockImplementation(async (code: string, orderAmount: number) => {
      if (code === 'EXPIRED99') {
        return {
          valid: false,
          voucherCode: code,
          discountAmount: 0,
          finalAmount: orderAmount,
          message: 'Mã giảm giá đã hết hạn sử dụng',
        } as any;
      }
      if (code === 'GIAM300K') {
        if (orderAmount < 1_500_000) {
          return {
            valid: false,
            voucherCode: code,
            discountAmount: 0,
            finalAmount: orderAmount,
            message: 'Đơn tiệc chưa đạt giá trị tối thiểu (Yêu cầu đơn từ 1,500,000 ₫)',
          } as any;
        }
        return {
          valid: true,
          voucherCode: 'GIAM300K',
          voucherName: 'Ưu đãi tiệc 300K',
          discountAmount: 300_000,
          finalAmount: orderAmount - 300_000,
          message: 'Áp dụng thành công',
        } as any;
      }
      return { valid: false, discountAmount: 0, finalAmount: orderAmount, message: 'Mã không tồn tại' } as any;
    });

    const createOrderSpy = vi
      .spyOn(orderService, 'createOrder')
      .mockRejectedValueOnce(new Error('Tạm thời gián đoạn kết nối'))
      .mockResolvedValueOnce({ id: 901, orderCode: 'ORD-20261220-0901' } as any);

    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/confirmation/:id" element={<div>Trang Xác Nhận Đơn #901</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Tôm Hùm Bỏ Lò Phô Mai')).toBeInTheDocument();
    expect(screen.getAllByText(/2\.000\.000/).length).toBeGreaterThan(0);

    // Fill venue location
    fireEvent.change(screen.getByLabelText('Địa điểm tổ chức'), {
      target: { value: '123 Nguyễn Huệ, Quận 1, TP.HCM' },
    });

    // 1) Submit once WITHOUT voucher (fails network) -> stores idempotencyKey #1 in sessionStorage
    const submitBtn = screen.getByRole('button', { name: /Xác nhận đặt tiệc/i });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());
    fireEvent.click(submitBtn);
    await waitFor(() => expect(createOrderSpy).toHaveBeenCalledTimes(1));
    const firstAttemptKey = createOrderSpy.mock.calls[0][1];
    expect(createOrderSpy.mock.calls[0][0].expectedTotalAmount).toBe(2_000_000);
    expect(createOrderSpy.mock.calls[0][0].voucherCode).toBeUndefined();

    // 2) Apply INVALID voucher -> rejected, error displayed, total remains 2.000.000 đ
    const voucherInput = screen.getByPlaceholderText(/Nhập mã voucher/i);
    fireEvent.change(voucherInput, { target: { value: 'expired99' } });
    fireEvent.click(screen.getByRole('button', { name: /^Áp dụng$/i }));

    expect(await screen.findByText(/Mã giảm giá đã hết hạn sử dụng/i)).toBeInTheDocument();
    expect(applySpy).toHaveBeenCalledWith('EXPIRED99', 2_000_000);

    // 3) Apply VALID voucher GIAM300K -> discount -300.000 đ, final payable 1.700.000 đ
    fireEvent.change(voucherInput, { target: { value: 'giam300k' } });
    fireEvent.click(screen.getByRole('button', { name: /^Áp dụng$/i }));

    expect(await screen.findByText(/Giảm giá voucher \(GIAM300K\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/-300\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/1\.700\.000/).length).toBeGreaterThan(0);

    // 4) Decrease tableCount from 4 -> 2 (subtotal = 1.000.000 đ < minOrder 1.500.000 đ) -> voucher auto-stripped!
    const tableSpinboxes = screen.getAllByRole('spinbutton');
    fireEvent.change(tableSpinboxes[0], { target: { value: '2' } });

    expect(await screen.findByText(/Mã GIAM300K đã tự động gỡ/i)).toBeInTheDocument();
    expect(screen.queryByText(/Giảm giá voucher \(GIAM300K\)/i)).not.toBeInTheDocument();

    // 5) Restore tableCount to 4 (2.000.000 đ), re-apply GIAM300K, and submit -> must send expectedTotalAmount=1.700.000 and a NEW idempotencyKey!
    fireEvent.change(tableSpinboxes[0], { target: { value: '4' } });
    await waitFor(() => expect(screen.getAllByText(/2\.000\.000/).length).toBeGreaterThan(0));

    const voucherInputAgain = screen.getByPlaceholderText(/Nhập mã voucher/i);
    fireEvent.change(voucherInputAgain, { target: { value: 'GIAM300K' } });
    fireEvent.click(screen.getByRole('button', { name: /^Áp dụng$/i }));
    await waitFor(() => expect(screen.getAllByText(/1\.700\.000/).length).toBeGreaterThan(0));

    await waitFor(() => expect(submitBtn).not.toBeDisabled());
    fireEvent.click(submitBtn);

    await waitFor(() => expect(createOrderSpy).toHaveBeenCalledTimes(2));
    const secondPayload = createOrderSpy.mock.calls[1][0];
    const secondAttemptKey = createOrderSpy.mock.calls[1][1];
    expect(secondPayload.voucherCode).toBe('GIAM300K');
    expect(secondPayload.expectedTotalAmount).toBe(1_700_000);
    expect(secondAttemptKey).not.toBe(firstAttemptKey);
    expect(await screen.findByText('Trang Xác Nhận Đơn #901')).toBeInTheDocument();
  });

  it('8. Full Chatbot AI Menu Advisor replaces menubar Gợi ý AI: opens from HomePage, renders multi-option menus, navigates to dish detail preserving chat history, saves menu, and goes to checkout', async () => {
    vi.spyOn(catalogService, 'getPublicCategories').mockResolvedValue([]);
    vi.spyOn(catalogService, 'getPublicDishes').mockResolvedValue([]);
    vi.spyOn(bookingSettingsService, 'getPublicBookingSettings').mockResolvedValue({
      minLeadTimeHours: 24,
      maxAdvanceBookingDays: 90,
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      table10PortionIncreasePercent: 60,
      table10PriceIncreasePercent: 60,
      serviceSlots: [],
    } as any);

    const chatSpy = vi.spyOn(chatbotService, 'sendMessage').mockResolvedValue({
      reply:
        'Dạ dựa trên nhu cầu **Tiệc cưới** (**8 bàn • Bàn 10 khách/bàn**, đã tránh **tôm**), em xin đề xuất **2 phương án thực đơn** dưới đây.',
      suggestedQuestions: ['⏱️ Khóa giữ kho nguyên liệu 15 phút là gì?'],
      suggestedMenus: [
        {
          name: 'Phương án 1: Tiệc Cưới Thanh Tao',
          reason: 'Cân bằng chi phí cho 8 bàn 10 khách.',
          pricePerTable: 1_900_000,
          tableCount: 8,
          guestsPerTable: 10,
          totalOrderAmount: 15_200_000,
          dishes: [
            { id: 701, code: 'D701', name: 'Súp Bào Ngư Vi Cá', categoryName: 'Khai vị', price: 450_000, quantityPerTable: 1 },
          ],
        },
        {
          name: 'Phương án 2: Tiệc Cưới Hoàng Gia',
          reason: 'Thịnh soạn, sang trọng chuẩn yến tiệc Bàn 10.',
          pricePerTable: 2_400_000,
          tableCount: 8,
          guestsPerTable: 10,
          totalOrderAmount: 19_200_000,
          dishes: [
            { id: 702, code: 'D702', name: 'Bò Wagyu Áp Chảo Sốt Tiêu', categoryName: 'Món chính', price: 950_000, quantityPerTable: 1 },
            { id: 703, code: 'D703', name: 'Chè Yến Tuyết Nhĩ', categoryName: 'Tráng miệng', price: 350_000, quantityPerTable: 1 },
          ],
        },
      ],
    } as any);

    const saveSpy = vi.spyOn(savedMenuService, 'createSavedMenu').mockResolvedValue({ id: 555 } as any);

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/dishes/:id" element={<div>TRANG CHI TIẾT MÓN #702</div>} />
            <Route path="/checkout" element={<div>TRANG CHECKOUT TỪ CHATBOT</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    // 1) Menubar (<header><nav>) must NOT have "Gợi ý AI" link anymore
    const headerEl = document.querySelector('header')!;
    expect(headerEl).not.toBeNull();
    expect(headerEl.querySelector('a[href="/ai-menu"]')).toBeNull();

    // 2) Clicking "Gợi ý thực đơn AI" button on HomePage opens ChatbotWidget with AI Advisor panel open
    const homeAiBtn = await screen.findByRole('button', { name: /^Gợi ý thực đơn AI$/i });
    fireEvent.click(homeAiBtn);

    expect(await screen.findByText(/Cấu hình gợi ý đa phương án thực đơn AI/i)).toBeInTheDocument();

    // 3) Configure Tiệc cưới, 8 bàn, Bàn 10, ngân sách 2.500.000, kiêng tôm and submit
    fireEvent.change(screen.getByLabelText('Loại tiệc AI'), { target: { value: 'Tiệc cưới' } });
    fireEvent.change(screen.getByLabelText('Số bàn AI'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Loại bàn AI'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Ngân sách AI'), { target: { value: '2500000' } });
    fireEvent.change(screen.getByLabelText('Món kiêng dị ứng AI'), { target: { value: 'tôm' } });

    fireEvent.click(screen.getByRole('button', { name: /Tạo phương án thực đơn AI/i }));

    await waitFor(() => expect(chatSpy).toHaveBeenCalledTimes(1));
    expect(chatSpy.mock.calls[0][2]).toMatchObject({
      multiOptionMode: true,
      eventType: 'Tiệc cưới',
      tableCount: 8,
      guestsPerTable: 10,
      budgetAmount: 2_500_000,
      excludedIngredients: 'tôm',
    });

    // 4) Renders option tabs -> switch to Phương án 2
    expect(await screen.findByText('Phương án 1: Tiệc Cưới Thanh Tao')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Phương án 2' }));
    expect(await screen.findByText('Phương án 2: Tiệc Cưới Hoàng Gia')).toBeInTheDocument();
    expect(screen.getByText('1. Bò Wagyu Áp Chảo Sốt Tiêu')).toBeInTheDocument();

    // 5) Click "Chi tiết" on dish #702 -> navigates straight to /dishes/702 AND keeps Chatbot open with full history!
    fireEvent.click(screen.getByLabelText('Xem chi tiết món Bò Wagyu Áp Chảo Sốt Tiêu'));
    expect(await screen.findByText('TRANG CHI TIẾT MÓN #702')).toBeInTheDocument();
    expect(screen.getByText('Phương án 2: Tiệc Cưới Hoàng Gia')).toBeInTheDocument();

    // 6) Save Phương án 2 directly inside Chatbot -> persists defaultGuestsPerTable=10, defaultTableCount=8, defaultGuestCount=80
    fireEvent.click(screen.getByRole('button', { name: /Lưu thực đơn/i }));
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận lưu/i }));

    await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1));
    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Phương án 2: Tiệc Cưới Hoàng Gia',
        defaultTableCount: 8,
        defaultGuestsPerTable: 10,
        defaultGuestCount: 80,
        source: 'AI_RECOMMENDATION',
        items: [
          { dishId: 702, quantityPerTable: 1 },
          { dishId: 703, quantityPerTable: 1 },
        ],
      })
    );

    // 7) Click "Đặt tiệc ngay" -> writes Table-10 draft and navigates to /checkout
    fireEvent.click(screen.getByRole('button', { name: /Đặt tiệc ngay/i }));
    expect(await screen.findByText('TRANG CHECKOUT TỪ CHATBOT')).toBeInTheDocument();
    const checkoutDraft = JSON.parse(sessionStorage.getItem('banquethub_builder_draft') || '{}');
    expect(checkoutDraft).toEqual({
      tableCount: 8,
      guestsPerTable: 10,
      guestCount: 80,
      items: [
        { dishId: 702, quantityPerTable: 1 },
        { dishId: 703, quantityPerTable: 1 },
      ],
    });
  });
});
