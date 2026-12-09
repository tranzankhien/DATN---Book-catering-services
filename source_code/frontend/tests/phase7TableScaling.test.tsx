import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminBookingSettingsPage } from '@/pages/admin/AdminBookingSettingsPage';
import { DishFormModal } from '@/features/admin/DishFormModal';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { bookingSettingsService } from '@/services/bookingSettingsService';
import { orderService } from '@/services/orderService';

const showToastMock = vi.fn();

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 2, fullName: 'Khách P7', email: 'p7@example.com', phone: '0912345678', role: 'ROLE_USER', active: true },
    isAuthenticated: true,
  }),
}));

vi.mock('@/services/bookingSettingsService', () => ({
  bookingSettingsService: {
    getAdminBookingSettings: vi.fn(),
    updateAdminBookingSettings: vi.fn(),
    getPublicBookingSettings: vi.fn(),
    getBookingAvailability: vi.fn(),
  },
}));

vi.mock('@/services/orderService', () => ({
  orderService: {
    previewOrder: vi.fn(),
    previewMenu: vi.fn(),
    createOrder: vi.fn(),
  },
}));

vi.mock('@/services/voucherService', () => ({
  voucherService: {
    getAvailableVouchers: vi.fn().mockResolvedValue([]),
    applyVoucher: vi.fn(),
  },
}));

vi.mock('@/components/maps/EventLocationField', () => ({
  EventLocationField: ({ value, onChange }: any) => (
    <input
      aria-label="Địa điểm"
      value={value}
      onChange={(e) => onChange(e.target.value, undefined)}
    />
  ),
}));

describe('Phase 7 (V31 / ISS-29): Table 6/10 Scaling & Dual Pricing UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('AdminBookingSettingsPage renders and updates table10 portion/price scaling percentages', async () => {
    vi.mocked(bookingSettingsService.getAdminBookingSettings).mockResolvedValue({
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
      serviceSlots: [
        { code: 'DINNER', name: 'Ca Tối', startTime: '17:30', endTime: '21:30', enabled: true },
      ],
    });
    vi.mocked(bookingSettingsService.updateAdminBookingSettings).mockImplementation(async (req) => ({
      ...req,
      updatedBy: 'Admin',
      updatedAt: new Date().toISOString(),
    }));

    render(
      <MemoryRouter>
        <AdminBookingSettingsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText('% tăng định lượng nguyên liệu bàn 10 (0–200%)')).toBeInTheDocument();
    });

    const portionInput = screen.getByLabelText('% tăng định lượng nguyên liệu bàn 10 (0–200%)') as HTMLInputElement;
    const priceInput = screen.getByLabelText('% tăng giá mặc định bàn 10 (0–200%)') as HTMLInputElement;
    fireEvent.change(portionInput, { target: { value: '75' } });
    fireEvent.change(priceInput, { target: { value: '65' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu cấu hình/i }));

    await waitFor(() => {
      expect(bookingSettingsService.updateAdminBookingSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          table10PortionIncreasePercent: 75,
          table10PriceIncreasePercent: 65,
        })
      );
    });
  });

  it('DishFormModal shows bàn 6 & bàn 10 dual price inputs, margin preview and scaled recipe quantity', () => {
    render(
      <DishFormModal
        initialDish={{
          id: 10,
          code: 'D10',
          name: 'Gà Hấp',
          price: 200000,
          priceTable10: 300000,
          table10PortionIncreasePercent: 60,
          table10PriceIncreasePercent: 60,
          status: 'ACTIVE',
          categoryId: 1,
          categoryCode: 'MAIN',
          categoryName: 'Món chính',
          recipeItems: [
            { id: 1, ingredientId: 5, ingredientCode: 'ING5', ingredientName: 'Gà ta', unit: 'kg', quantity: 1 },
          ],
          createdAt: '2026-12-01T10:00:00+07:00',
          updatedAt: '2026-12-01T10:00:00+07:00',
        }}
        categories={[{ id: 1, code: 'MAIN', name: 'Món chính', displayOrder: 1, active: true }]}
        ingredients={[{ id: 5, code: 'ING5', name: 'Gà ta', unit: 'kg', minStockThreshold: 1, currentStock: 50, avgUnitCost: 120000, lowStock: false, active: true }]}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText(/Đơn giá bàn 6 khách/i)).toBeInTheDocument();
    expect(screen.getByText(/Đơn giá bàn 10 khách/i)).toBeInTheDocument();
    expect(screen.getByText('Bàn 10: 1.6')).toBeInTheDocument();
  });

  it('CheckoutPage toggles between Bàn 6 and Bàn 10 syncing guestCount and preview payload', async () => {
    sessionStorage.setItem(
      'banquethub_builder_draft',
      JSON.stringify({
        tableCount: 2,
        guestsPerTable: 6,
        guestCount: 12,
        items: [{ dishId: 1, quantityPerTable: 1 }],
      })
    );

    vi.mocked(bookingSettingsService.getPublicBookingSettings).mockResolvedValue({
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      maxAdvanceBookingDays: 90,
      table10PortionIncreasePercent: 60,
      table10PriceIncreasePercent: 60,
      serviceSlots: [
        { code: 'DINNER', name: 'Ca Tối', startTime: '17:30', endTime: '21:30', enabled: true },
      ],
    });
    vi.mocked(bookingSettingsService.getBookingAvailability).mockResolvedValue({
      date: '2026-12-20',
      dateFull: false,
      serviceHoursEnabled: true,
      serviceStartTime: '07:30',
      serviceEndTime: '21:30',
      minLeadTimeHours: 24,
      slots: [{ code: 'DINNER', name: 'Ca Tối', startTime: '17:30', endTime: '21:30', enabled: true, full: false }],
    });
    vi.mocked(orderService.previewOrder).mockImplementation(async (req) => ({
      tableCount: req.tableCount,
      guestsPerTable: req.guestsPerTable ?? 6,
      pricePerTable: req.guestsPerTable === 10 ? 320000 : 200000,
      totalAmount: req.tableCount * (req.guestsPerTable === 10 ? 320000 : 200000),
      items: [{ dishId: 1, dishCode: 'D1', dishName: 'Gà', unitPrice: req.guestsPerTable === 10 ? 320000 : 200000, quantityPerTable: 1, totalQuantity: req.tableCount, lineTotal: req.tableCount * 200000 }],
      ingredientDemands: [],
      canProceed: true,
      validationMessages: [],
    }));

    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <CheckoutPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Bàn 6 người\/bàn/i)).toBeInTheDocument();
      expect(orderService.previewOrder).toHaveBeenCalledWith(
        expect.objectContaining({ tableCount: 2, guestsPerTable: 6 })
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Bàn 10 người\/bàn/i }));

    await waitFor(() => {
      expect(orderService.previewOrder).toHaveBeenCalledWith(
        expect.objectContaining({ tableCount: 2, guestsPerTable: 10 })
      );
    });
  });
});
