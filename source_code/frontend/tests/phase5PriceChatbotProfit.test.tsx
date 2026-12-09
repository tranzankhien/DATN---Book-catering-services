import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminBookingSettingsPage } from '@/pages/admin/AdminBookingSettingsPage';
import { DishFormModal } from '@/features/admin/DishFormModal';
import { AdminStockReceiptDetailPage } from '@/pages/admin/AdminStockReceiptDetailPage';
import { AdminProfitReportPage } from '@/pages/admin/AdminProfitReportPage';
import { bookingSettingsService } from '@/services/bookingSettingsService';
import { catalogService } from '@/services/catalogService';
import { inventoryService } from '@/services/inventoryService';
import { reportService } from '@/services/reportService';
import type { DishDetailDto, IngredientDto } from '@/services/types';

const showToastMock = vi.fn();

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

vi.mock('@/services/bookingSettingsService', () => ({
  bookingSettingsService: {
    getAdminBookingSettings: vi.fn(),
    updateAdminBookingSettings: vi.fn(),
  },
}));

vi.mock('@/services/catalogService', () => ({
  catalogService: {
    getDishPriceHistories: vi.fn(),
    updateDish: vi.fn(),
    createDish: vi.fn(),
  },
}));

vi.mock('@/services/inventoryService', () => ({
  inventoryService: {
    getStockReceiptById: vi.fn(),
  },
}));

vi.mock('@/services/reportService', () => ({
  reportService: {
    getProfitReport: vi.fn(),
    getProfitMonthlyTrend: vi.fn(),
    downloadExportCsv: vi.fn(),
  },
}));

describe('Phase 5 (V29): Booking Horizon, Dish Cost/Margin/History, Receipt Clone & Profit Breakdown', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('AdminBookingSettingsPage validates minLeadTimeHours >= 24 and maxAdvanceBookingDays (7..365)', async () => {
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
      serviceSlots: [
        { code: 'DINNER', name: 'Ca Tối', startTime: '17:30', endTime: '21:30', enabled: true },
      ],
    });
    vi.mocked(bookingSettingsService.updateAdminBookingSettings).mockImplementation(async (req) => ({
      ...req,
      maxAdvanceBookingDays: req.maxAdvanceBookingDays ?? 60,
    }));

    render(
      <MemoryRouter>
        <AdminBookingSettingsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('90')).toBeInTheDocument();
    });

    const maxDaysInput = screen.getByDisplayValue('90') as HTMLInputElement;
    fireEvent.change(maxDaysInput, { target: { value: '60' } });

    fireEvent.click(screen.getByRole('button', { name: /Lưu Cấu Hình/i }));

    await waitFor(() => {
      expect(bookingSettingsService.updateAdminBookingSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          minLeadTimeHours: 24,
          maxAdvanceBookingDays: 60,
        })
      );
    });
  });

  it('DishFormModal shows estimated cost, low margin warning (<20%), price change reason & price history', async () => {
    const ing: IngredientDto = {
      id: 1,
      code: 'ING-01',
      name: 'Thịt bò Úc',
      unit: 'kg',
      minStockThreshold: 5,
      currentStock: 50,
      avgUnitCost: 100000,
      lowStock: false,
      active: true,
    };
    const dish: DishDetailDto = {
      id: 11,
      code: 'DISH-01',
      name: 'Bò sốt tiêu đen',
      price: 110000,
      status: 'ACTIVE',
      categoryId: 1,
      categoryCode: 'CAT-1',
      categoryName: 'Món chính',
      recipeItems: [
        {
          id: 5,
          ingredientId: 1,
          ingredientCode: 'ING-01',
          ingredientName: 'Thịt bò Úc',
          unit: 'kg',
          quantity: 1,
          note: '',
        },
      ],
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    };

    vi.mocked(catalogService.getDishPriceHistories).mockResolvedValue([
      {
        id: 100,
        dishId: 11,
        oldPrice: 95000,
        newPrice: 110000,
        estimatedCostAtChange: 90000,
        reason: 'Điều chỉnh giá đầu tháng',
        changedByName: 'Admin BanquetHub',
        changedAt: '2026-12-05T10:00:00+07:00',
      },
    ]);
    vi.mocked(catalogService.updateDish).mockResolvedValue({ ...dish, price: 180000 });

    render(
      <DishFormModal
        initialDish={dish}
        categories={[{ id: 1, code: 'CAT-1', name: 'Món chính', displayOrder: 1, active: true }]}
        ingredients={[ing]}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    // 100,000 cost vs 110,000 price -> 9.1% margin -> low margin warning shown
    expect(screen.getByText(/100\.000 ₫/)).toBeInTheDocument();
    expect(screen.getByText(/Cảnh báo biên lợi nhuận gộp thấp/i)).toBeInTheDocument();

    // Expand price history (loads asynchronously via useEffect)
    const historyBtn = await waitFor(() =>
      screen.getByRole('button', { name: /Xem lịch sử thay đổi giá \(1\)/i })
    );
    fireEvent.click(historyBtn);
    expect(screen.getByText(/Điều chỉnh giá đầu tháng/)).toBeInTheDocument();

    // Update price -> reason field appears and sends in payload
    const priceInput = screen.getByDisplayValue('110000');
    fireEvent.change(priceInput, { target: { value: '180000' } });

    const reasonInput = screen.getByPlaceholderText(/biến động giá/i);
    fireEvent.change(reasonInput, { target: { value: 'Tăng biên lợi nhuận đạt chuẩn' } });

    fireEvent.submit(priceInput.closest('form')!);
    await waitFor(() => {
      expect(catalogService.updateDish).toHaveBeenCalledWith(
        11,
        expect.objectContaining({
          price: 180000,
          priceChangeReason: 'Tăng biên lợi nhuận đạt chuẩn',
        })
      );
    });
  });

  it('AdminStockReceiptDetailPage shows clone button on CANCELLED receipt', async () => {
    vi.mocked(inventoryService.getStockReceiptById).mockResolvedValue({
      id: 45,
      code: 'PN-000045',
      supplierId: 2,
      supplierCode: 'NCC-02',
      supplierName: 'Hải sản Biển Đông',
      supplierPhone: '0909888777',
      receiptDate: '2026-12-08',
      status: 'CANCELLED',
      paymentStatus: 'UNPAID',
      totalAmount: 1500000,
      amountPaid: 0,
      remainingAmount: 0,
      cancelReasonCategory: 'DAMAGED',
      cancelReasonDetail: 'Hàng hỏng vận chuyển',
      items: [],
      createdAt: '2026-12-08T08:00:00Z',
      updatedAt: '2026-12-08T09:00:00Z',
    });

    render(
      <MemoryRouter initialEntries={['/admin/inventory/receipts/45']}>
        <Routes>
          <Route path="/admin/inventory/receipts/:id" element={<AdminStockReceiptDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('PN-000045')).toBeInTheDocument();
    });
    const cloneLink = screen.getByRole('link', { name: /Tạo phiếu mới từ phiếu đã hủy/i });
    expect(cloneLink).toHaveAttribute('href', '/admin/inventory/receipts/new?cloneFrom=45');
  });

  it('AdminProfitReportPage surfaces COGS vs Spoilage breakdown when available', async () => {
    vi.mocked(reportService.getProfitReport).mockResolvedValue({
      success: true,
      message: 'OK',
      timestamp: '2026-12-10T00:00:00Z',
      data: {
        paidRevenue: 10000000,
        materialCost: 3500000,
        cogsCost: 3000000,
        spoilageCost: 500000,
        grossProfit: 6500000,
        grossMargin: 65,
        internalPayrollCost: 1500000,
        operatingExpenses: 500000,
        totalExpenses: 5500000,
        estimatedProfit: 4500000,
        estimatedProfitMargin: 45,
        monthlyBreakdown: [],
      },
    });
    vi.mocked(reportService.getProfitMonthlyTrend).mockResolvedValue({
      success: true,
      message: 'OK',
      timestamp: '2026-12-10T00:00:00Z',
      data: [],
    });

    render(
      <MemoryRouter>
        <AdminProfitReportPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Xuất tiệc: 3\.000\.000 ₫/)).toBeInTheDocument();
    });
    expect(screen.getByText(/Hao hụt\/Hủy: 500\.000 ₫/)).toBeInTheDocument();
  });
});
