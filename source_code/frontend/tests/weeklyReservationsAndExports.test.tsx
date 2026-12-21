import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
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
    getEligibleOrders: vi.fn(),
    createRequest: vi.fn(),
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
    expect(screen.getByText(/Tuần:\s*2026-12-14 → 2026-12-20/)).toBeInTheDocument();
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

  it('AdminStockExportsPage create modal supports accent-insensitive search and multi-select ingredients', async () => {
    vi.mocked(stockExportService.listRequests).mockResolvedValue([]);
    vi.mocked(stockExportService.getActiveIngredients).mockResolvedValue([
      {
        id: 10,
        code: 'ING-BO-01',
        name: 'Bò Úc thăn nội',
        unit: 'kg',
        minStockThreshold: 5,
        currentStock: 25,
        avgUnitCost: 220000,
        lowStock: false,
        active: true,
        usedInRecipe: true,
      },
      {
        id: 11,
        code: 'ING-TOM-02',
        name: 'Tôm sú biển',
        unit: 'kg',
        minStockThreshold: 3,
        currentStock: 14,
        avgUnitCost: 280000,
        lowStock: false,
        active: true,
        usedInRecipe: true,
      },
      {
        id: 12,
        code: 'ING-CA-03',
        name: 'Cá hồi Na Uy',
        unit: 'kg',
        minStockThreshold: 4,
        currentStock: 18,
        avgUnitCost: 340000,
        lowStock: false,
        active: true,
        usedInRecipe: true,
      },
    ]);
    vi.mocked(stockExportService.getEligibleOrders).mockResolvedValue([
      {
        orderId: 501,
        orderCode: 'ORD-20261228-0501',
        customerName: 'Công ty Đại Phát',
        tableCount: 15,
        eventLocation: 'Sảnh Diamond',
        eventDateTime: '2026-12-28T18:00:00+07:00',
        setupDateTime: '2026-12-28T15:30:00+07:00',
        hasActiveExportRequest: false,
        items: [
          {
            ingredientId: 10,
            ingredientCode: 'ING-BO-01',
            ingredientName: 'Bò Úc thăn nội',
            unit: 'kg',
            reservedQuantity: 10,
            consumedQuantity: 3.5,
            remainingQuantity: 6.5,
          },
        ],
      },
    ]);
    vi.mocked(stockExportService.createRequest).mockResolvedValue({
      id: 99,
      code: 'PXK-000099',
      recipientName: 'Nguyễn Văn Bếp',
      recipientRole: 'Tổ bếp nóng',
      purpose: 'Xuất nấu tiệc 20 bàn',
      neededAt: '2026-12-21T16:00:00+07:00',
      status: 'PENDING',
      exportBatchCount: 0,
      createdAt: '2026-12-20T19:00:00+07:00',
      items: [],
      batches: [],
    } as any);

    render(
      <MemoryRouter>
        <AdminStockExportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(stockExportService.getActiveIngredients).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Lập phiếu xuất kho/i }));

    // 1. Mặc định ở chế độ Xuất theo đơn đặt tiệc: tìm chọn đơn ORD-20261228-0501 sẽ tự điền Bò Úc thăn nội = 6.5 kg và gắn orderId = 501
    const orderCombobox = screen.getByRole('combobox', { name: /Đơn đặt tiệc cần xuất kho/i });
    fireEvent.focus(orderCombobox);
    fireEvent.change(orderCombobox, { target: { value: 'dai phat' } });
    fireEvent.click(screen.getByRole('option', { name: /ORD-20261228-0501/i }));

    expect((screen.getByLabelText('Số lượng Bò Úc thăn nội') as HTMLInputElement).value).toBe('6.5');
    fireEvent.change(screen.getByPlaceholderText('VD: Nguyễn Văn Bếp'), {
      target: { value: 'Bếp trưởng Minh' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo phiếu xuất kho' }));

    await waitFor(() => {
      expect(stockExportService.createRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: 501,
          recipientName: 'Bếp trưởng Minh',
          purpose: 'Xuất nguyên liệu phục vụ đơn tiệc ORD-20261228-0501',
          neededAt: '2026-12-28T15:30:00+07:00',
          items: [{ ingredientId: 10, requestedQuantity: 6.5, note: undefined }],
        })
      );
    });

    // 2. Mở lại modal và chuyển sang Xuất lẻ nội bộ không gắn đơn -> tìm không dấu và chọn nhiều nguyên liệu
    vi.mocked(stockExportService.createRequest).mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Lập phiếu xuất kho/i }));
    fireEvent.click(screen.getByRole('button', { name: /Xuất lẻ nội bộ không gắn đơn/i }));

    const searchCombobox = screen.getByRole('combobox', { name: /Danh sách nguyên liệu yêu cầu/i });
    fireEvent.focus(searchCombobox);
    fireEvent.change(searchCombobox, { target: { value: 'bo uc' } });

    // Chỉ hiển thị Bò Úc thăn nội, lọc ẩn Tôm sú biển và Cá hồi Na Uy
    expect(screen.getByRole('option', { name: /Bò Úc thăn nội/i })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Tôm sú biển/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: /Bò Úc thăn nội/i }));

    // Tìm tiếp theo mã ING-CA-03 và chọn thêm nguyên liệu thứ 2 trong cùng ô đa lựa chọn
    fireEvent.change(searchCombobox, { target: { value: 'ING-CA-03' } });
    fireEvent.click(screen.getByRole('option', { name: /Cá hồi Na Uy/i }));

    // Sửa số lượng Bò Úc thành 3.5 và giữ nguyên khi danh sách đã có 2 lựa chọn
    const beefQtyInput = screen.getByLabelText('Số lượng Bò Úc thăn nội') as HTMLInputElement;
    fireEvent.change(beefQtyInput, { target: { value: '3.5' } });
    const salmonNoteInput = screen.getByLabelText('Ghi chú Cá hồi Na Uy') as HTMLInputElement;
    fireEvent.change(salmonNoteInput, { target: { value: 'Sơ chế phi lê' } });

    fireEvent.change(screen.getByPlaceholderText('VD: Nguyễn Văn Bếp'), {
      target: { value: 'Nguyễn Văn Bếp' },
    });
    fireEvent.change(screen.getByPlaceholderText('VD: Xuất chế biến tiệc tối 30 bàn'), {
      target: { value: 'Xuất nấu tiệc 20 bàn' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tạo phiếu xuất kho' }));

    await waitFor(() => {
      expect(stockExportService.createRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: undefined,
          recipientName: 'Nguyễn Văn Bếp',
          purpose: 'Xuất nấu tiệc 20 bàn',
          items: [
            { ingredientId: 10, requestedQuantity: 3.5, note: undefined },
            { ingredientId: 12, requestedQuantity: 1, note: 'Sơ chế phi lê' },
          ],
        })
      );
    });
  });

  it('AdminStockExportsPage filters by DateRangePicker, performer, banquet order, status, and resets cleanly', async () => {
    vi.mocked(stockExportService.listRequests).mockResolvedValue([
      {
        id: 101,
        code: 'PXK-000101',
        orderId: 501,
        orderCodeSnapshot: 'ORD-20261215-0501',
        recipientName: 'Bếp trưởng Minh',
        recipientRole: 'Tổ bếp nóng',
        purpose: 'Xuất chế biến tiệc cưới 30 bàn',
        neededAt: '2026-12-15T10:00:00+07:00',
        status: 'IN_PROGRESS',
        exportBatchCount: 1,
        requestedByName: 'Nhân viên Bếp',
        createdAt: '2026-12-10T08:30:00+07:00',
        updatedAt: '2026-12-14T09:00:00+07:00',
        items: [],
        batches: [
          {
            id: 1,
            batchNo: 1,
            handedOverTo: 'Bếp trưởng Minh',
            issuedByName: 'Thủ kho Hoàng',
            issuedAt: '2026-12-14T09:00:00+07:00',
            items: [],
          },
        ],
      },
      {
        id: 102,
        code: 'PXK-000102',
        orderId: null,
        orderCodeSnapshot: null,
        recipientName: 'Tổ sơ chế Lan',
        recipientRole: 'Tổ sơ chế',
        purpose: 'Xuất lẻ thử món thực đơn mới',
        neededAt: '2026-12-18T14:00:00+07:00',
        status: 'PENDING',
        exportBatchCount: 0,
        requestedByName: 'Quản lý Khoa',
        createdAt: '2026-12-12T11:00:00+07:00',
        updatedAt: '2026-12-12T11:00:00+07:00',
        items: [],
        batches: [],
      },
      {
        id: 103,
        code: 'PXK-000103',
        orderId: 502,
        orderCodeSnapshot: 'ORD-20261220-0502',
        recipientName: 'Bếp phó Nam',
        recipientRole: 'Bếp lạnh',
        purpose: 'Xuất tiệc tất niên công ty',
        neededAt: '2026-12-20T09:00:00+07:00',
        status: 'CANCELLED',
        exportBatchCount: 0,
        requestedByName: 'Nhân viên Bếp',
        createdAt: '2026-12-13T15:00:00+07:00',
        updatedAt: '2026-12-14T16:00:00+07:00',
        items: [],
        batches: [],
      },
    ]);
    vi.mocked(stockExportService.getActiveIngredients).mockResolvedValue([]);
    vi.mocked(stockExportService.getEligibleOrders).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <AdminStockExportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('PXK-000101')).toBeInTheDocument();
      expect(screen.getByText('PXK-000102')).toBeInTheDocument();
      expect(screen.getByText('PXK-000103')).toBeInTheDocument();
    });

    // 1. Lọc theo Người thực hiện: Thủ kho Hoàng (người xuất đợt 1 của PXK-000101)
    fireEvent.change(screen.getByLabelText('Lọc theo người thực hiện'), {
      target: { value: 'Thủ kho Hoàng' },
    });
    expect(screen.getByText('PXK-000101')).toBeInTheDocument();
    expect(screen.queryByText('PXK-000102')).not.toBeInTheDocument();
    expect(screen.queryByText('PXK-000103')).not.toBeInTheDocument();

    // 2. Xóa bộ lọc -> hiển thị lại cả 3 phiếu
    fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    expect(screen.getByText('PXK-000102')).toBeInTheDocument();
    expect(screen.getByText('PXK-000103')).toBeInTheDocument();

    // 3. Lọc theo Đơn tiệc: Xuất lẻ nội bộ -> chỉ còn PXK-000102
    fireEvent.change(screen.getByLabelText('Lọc theo đơn tiệc'), {
      target: { value: 'STANDALONE' },
    });
    expect(screen.getByText('PXK-000102')).toBeInTheDocument();
    expect(screen.queryByText('PXK-000101')).not.toBeInTheDocument();

    // Lọc theo mã đơn cụ thể ORD-20261215-0501 (ô tìm nhiều lựa chọn) -> chỉ còn PXK-000101
    fireEvent.change(screen.getByLabelText('Lọc theo đơn tiệc'), { target: { value: 'ALL' } });
    const orderBox = screen.getByRole('combobox', { name: /Tìm phiếu, đơn tiệc, người nhận/i });
    fireEvent.focus(orderBox);
    fireEvent.change(orderBox, { target: { value: '0501' } });
    fireEvent.click(screen.getByRole('option', { name: /ORD-20261215-0501/i }));
    expect(screen.getByText('PXK-000101')).toBeInTheDocument();
    expect(screen.queryByText('PXK-000102')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));

    // Lọc theo người nhận: Bếp phó Nam -> chỉ còn PXK-000103
    const recipientBox = screen.getByRole('combobox', { name: /Tìm phiếu, đơn tiệc, người nhận/i });
    fireEvent.focus(recipientBox);
    fireEvent.change(recipientBox, { target: { value: 'bep pho' } });
    fireEvent.click(screen.getByRole('option', { name: /Bếp phó Nam/i }));
    expect(screen.getByText('PXK-000103')).toBeInTheDocument();
    expect(screen.queryByText('PXK-000101')).not.toBeInTheDocument();
    expect(screen.queryByText('PXK-000102')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));

    // 4. Lọc theo Trạng thái: Đã hủy theo đơn -> chỉ còn PXK-000103
    fireEvent.change(screen.getByLabelText('Lọc theo trạng thái'), {
      target: { value: 'CANCELLED' },
    });
    expect(screen.getByText('PXK-000103')).toBeInTheDocument();
    expect(screen.queryByText('PXK-000101')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));

    // 5. Lọc theo Khoảng ngày xuất kho (DateRangePicker): 14/12/2026 -> 16/12/2026
    // Mặc định theo Ngày cần xuất (15/12) -> khớp PXK-000101
    fireEvent.click(screen.getByRole('button', { name: /Khoảng ngày xuất kho/i }));
    const dialog = await screen.findByRole('dialog', { name: 'Khoảng ngày xuất kho' });
    fireEvent.click(dialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-14"]')!);
    fireEvent.click(dialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-16"]')!);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Áp dụng' }));

    expect(screen.getByText('PXK-000101')).toBeInTheDocument();
    expect(screen.queryByText('PXK-000102')).not.toBeInTheDocument();
    expect(screen.queryByText('PXK-000103')).not.toBeInTheDocument();

    // Đổi tiêu chí sang Ngày xuất đợt (batch issuedAt = 14/12/2026) -> vẫn khớp PXK-000101
    fireEvent.change(screen.getByLabelText('Tiêu chí ngày lọc'), {
      target: { value: 'ISSUED_AT' },
    });
    expect(screen.getByText('PXK-000101')).toBeInTheDocument();
    expect(screen.queryByText('PXK-000102')).not.toBeInTheDocument();
  });

  it('AdminStockExportsPage does not render quick date preset buttons outside the picker', async () => {
    vi.mocked(stockExportService.listRequests).mockResolvedValue([
      {
        id: 201,
        code: 'PXK-000201',
        recipientName: 'Bếp A',
        purpose: 'Xuất lẻ',
        neededAt: '2020-01-05T10:00:00+07:00',
        status: 'PENDING',
        exportBatchCount: 0,
        createdAt: '2020-01-01T08:00:00+07:00',
        updatedAt: '2020-01-01T08:00:00+07:00',
        items: [],
        batches: [],
      } as any,
    ]);
    vi.mocked(stockExportService.getActiveIngredients).mockResolvedValue([]);
    vi.mocked(stockExportService.getEligibleOrders).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <AdminStockExportsPage />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText('PXK-000201')).toBeInTheDocument());

    for (const label of ['Hôm nay', 'Ngày mai', '7 ngày tới', '7 ngày qua', 'Tháng này']) {
      expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument();
    }
  });
});
