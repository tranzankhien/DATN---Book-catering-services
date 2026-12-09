import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminReservationsPage } from '@/pages/admin/AdminReservationsPage';
import { AdminStockExportsPage } from '@/pages/admin/AdminStockExportsPage';
import { IngredientFormModal } from '@/features/admin/IngredientFormModal';
import { reservationService } from '@/services/reservationService';
import { supplierService } from '@/services/supplierService';
import { stockExportService } from '@/services/stockExportService';
import { catalogService } from '@/services/catalogService';
import type {
  IngredientDto,
  StockAvailabilityDto,
  StockReservationDto,
  SupplierDto,
} from '@/services/types';

const showToastMock = vi.fn();

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

vi.mock('@/services/reservationService', () => ({
  reservationService: {
    getAvailability: vi.fn(),
    getReservations: vi.fn(),
    schedulePurchase: vi.fn(),
  },
}));

vi.mock('@/services/supplierService', () => ({
  supplierService: {
    getSuppliers: vi.fn(),
  },
}));

vi.mock('@/services/stockExportService', () => ({
  stockExportService: {
    listRequests: vi.fn(),
    getActiveIngredients: vi.fn(),
  },
}));

vi.mock('@/services/catalogService', () => ({
  catalogService: {
    createIngredient: vi.fn(),
    updateIngredient: vi.fn(),
  },
}));

function makeAvailability(overrides: Partial<StockAvailabilityDto> = {}): StockAvailabilityDto {
  return {
    ingredientId: 10,
    ingredientCode: 'ING-BO-01',
    ingredientName: 'Bò Úc thăn ngoại',
    unit: 'kg',
    physicalStock: 12,
    reservedStock: 20,
    availableStock: 0,
    minStockThreshold: 5,
    lowStock: true,
    weeklySupplyCapacity: 100,
    currentWeekReserved: 20,
    futureWeeksReserved: 35,
    plannedReceiptQty: 15,
    needToPurchase: 10,
    weekStart: '2026-12-07',
    weekEnd: '2026-12-13',
    ...overrides,
  };
}

function makeReservation(overrides: Partial<StockReservationDto> = {}): StockReservationDto {
  return {
    id: 51,
    orderId: 301,
    orderCode: 'ORD-2026-00301',
    customerName: 'Nguyễn Minh Tuấn',
    eventDateTime: '2026-12-18T18:00:00+07:00',
    eventWeekStart: '2026-12-14',
    eventWeekEnd: '2026-12-20',
    status: 'WEEKLY_COMMITTED',
    expiresAt: '2026-12-10T10:15:00+07:00',
    createdAt: '2026-12-10T10:00:00+07:00',
    releasedAt: null,
    items: [
      {
        id: 1,
        ingredientId: 10,
        ingredientCode: 'ING-BO-01',
        ingredientName: 'Bò Úc thăn ngoại',
        unit: 'kg',
        reservedQuantity: 18,
      },
    ],
    ...overrides,
  };
}

describe('Phase 4: Weekly Virtual Stock Reservations & Export Statuses', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('AdminReservationsPage renders 4 weekly columns, handles week selection, WEEKLY_COMMITTED badge, and schedules weekly purchase', async () => {
    vi.mocked(reservationService.getAvailability).mockResolvedValue([makeAvailability()]);
    vi.mocked(reservationService.getReservations).mockResolvedValue({
      content: [makeReservation()],
      totalElements: 1,
      totalPages: 1,
      size: 10,
      number: 0,
    });
    vi.mocked(supplierService.getSuppliers).mockResolvedValue([
      {
        id: 7,
        code: 'NCC-01',
        name: 'Thực phẩm Sạch Đông Á',
        phone: '0909111222',
        active: true,
        stockReceiptsCount: 3,
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      } as SupplierDto,
    ]);
    vi.mocked(reservationService.schedulePurchase).mockResolvedValue({
      id: 99,
      code: 'PN-000099',
      supplierId: 7,
      supplierCode: 'NCC-01',
      supplierName: 'Thực phẩm Sạch Đông Á',
      supplierPhone: '0909111222',
      receiptDate: '2026-12-07',
      plannedReceiptDate: '2026-12-07',
      status: 'DRAFT',
      paymentStatus: 'UNPAID',
      totalAmount: 0,
      amountPaid: 0,
      remainingAmount: 0,
      createdAt: '2026-12-10T10:00:00Z',
      updatedAt: '2026-12-10T10:00:00Z',
    });

    render(
      <MemoryRouter>
        <AdminReservationsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Bò Úc thăn ngoại')).toBeInTheDocument();
    });

    expect(screen.getByText('Đang giữ tuần này')).toBeInTheDocument();
    expect(screen.getByText('Đã đặt các tuần sau')).toBeInTheDocument();
    expect(screen.getByText('Đã nhập dự kiến tuần')).toBeInTheDocument();
    expect(screen.getByText('Cần mua thêm tuần này')).toBeInTheDocument();
    expect(screen.getByText(/35 kg/)).toBeInTheDocument();
    expect(screen.getByText(/15 kg/)).toBeInTheDocument();
    expect(screen.getByText(/10 kg/)).toBeInTheDocument();

    const weekSelect = screen.getByLabelText('Chọn tuần') as HTMLSelectElement;
    expect(weekSelect.options.length).toBeGreaterThanOrEqual(3);
    const secondWeekValue = weekSelect.options[1].value;
    fireEvent.change(weekSelect, { target: { value: secondWeekValue } });

    await waitFor(() => {
      expect(reservationService.getAvailability).toHaveBeenCalledWith(secondWeekValue);
    });

    // Open schedule purchase modal & submit
    fireEvent.click(screen.getByRole('button', { name: /Lập lịch nhập kho hàng tuần/i }));

    await waitFor(() => {
      expect(screen.getByText(/Tạo phiếu nhập bản nháp/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tạo phiếu nhập dự kiến/i }));

    await waitFor(() => {
      expect(reservationService.schedulePurchase).toHaveBeenCalledWith(
        expect.objectContaining({
          weekStart: secondWeekValue,
          supplierId: 7,
          items: [{ ingredientId: 10, quantity: 10 }],
        })
      );
    });

    // Switch to reservations tab and verify WEEKLY_COMMITTED badge + week range
    fireEvent.click(screen.getByRole('button', { name: /Nhật ký giữ kho/i }));
    await waitFor(() => {
      expect(screen.getByText('ORD-2026-00301')).toBeInTheDocument();
    });
    expect(screen.getAllByText('Đã cam kết tuần sau').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/2026-12-14 → 2026-12-20/).length).toBeGreaterThanOrEqual(2);
  });

  it('AdminStockExportsPage renders CANCELLED status badge properly', async () => {
    vi.mocked(stockExportService.listRequests).mockResolvedValue([
      {
        id: 21,
        code: 'XK-000021',
        orderId: 301,
        orderCodeSnapshot: 'ORD-2026-00301',
        recipientName: 'Trần Văn Bếp',
        recipientRole: 'Bếp trưởng',
        purpose: 'Xuất nguyên liệu tiệc đã hủy',
        neededAt: '2026-12-15T09:00:00+07:00',
        status: 'CANCELLED',
        exportBatchCount: 0,
        createdAt: '2026-12-10T08:00:00+07:00',
        updatedAt: '2026-12-10T09:00:00+07:00',
        items: [],
        batches: [],
      },
    ]);
    vi.mocked(stockExportService.getActiveIngredients).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <AdminStockExportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('XK-000021')).toBeInTheDocument();
    });
    expect(screen.getByText('Đã hủy (Theo đơn)')).toBeInTheDocument();
  });

  it('IngredientFormModal validates and submits weeklySupplyCapacity properly', async () => {
    const initial: IngredientDto = {
      id: 10,
      code: 'ING-BO-01',
      name: 'Bò Úc',
      unit: 'kg',
      minStockThreshold: 5,
      currentStock: 20,
      avgUnitCost: 220000,
      lowStock: false,
      weeklySupplyCapacity: 80,
      active: true,
      usedInRecipe: false,
    };

    const onSaved = vi.fn();
    vi.mocked(catalogService.updateIngredient).mockResolvedValue({
      ...initial,
      weeklySupplyCapacity: 150,
    });

    render(
      <IngredientFormModal
        initialIngredient={initial}
        onClose={vi.fn()}
        onSaved={onSaved}
      />
    );

    const weeklyInput = screen.getByPlaceholderText(/Áp dụng cho đặt tiệc tuần tương lai/i) as HTMLInputElement;
    expect(weeklyInput.value).toBe('80');

    // Invalid <= 0
    fireEvent.change(weeklyInput, { target: { value: '0' } });
    fireEvent.submit(weeklyInput.closest('form')!);
    await waitFor(() => {
      expect(screen.getByText(/Hạn mức cung ứng tuần phải lớn hơn 0/i)).toBeInTheDocument();
    });
    expect(catalogService.updateIngredient).not.toHaveBeenCalled();

    // Valid > 0
    fireEvent.change(weeklyInput, { target: { value: '150' } });
    fireEvent.submit(weeklyInput.closest('form')!);
    await waitFor(() => {
      expect(catalogService.updateIngredient).toHaveBeenCalledWith(
        10,
        expect.objectContaining({ weeklySupplyCapacity: 150 })
      );
    });
    expect(onSaved).toHaveBeenCalled();
  });
});
