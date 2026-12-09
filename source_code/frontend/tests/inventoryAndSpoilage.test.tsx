import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminIngredientsInventoryPage } from '@/pages/admin/AdminIngredientsInventoryPage';
import { EmployeeSpoilageReportsPage } from '@/pages/employee/EmployeeSpoilageReportsPage';
import { inventoryService } from '@/services/inventoryService';
import type { IngredientDto, Role, StockAdjustmentDto } from '@/services/types';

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

function makeIngredient(overrides: Partial<IngredientDto> = {}): IngredientDto {
  return {
    id: 101,
    code: 'ING-TOM-SU',
    name: 'Tôm sú tươi',
    unit: 'kg',
    currentStock: 20,
    minStockThreshold: 5,
    avgUnitCost: 150000,
    active: true,
    usedInRecipe: true,
    createdAt: '2026-12-01T08:00:00+07:00',
    updatedAt: '2026-12-08T08:00:00+07:00',
    ...overrides,
  };
}

function makeAdjustment(overrides: Partial<StockAdjustmentDto> = {}): StockAdjustmentDto {
  return {
    id: 11,
    code: 'DC-000011',
    ingredientId: 101,
    ingredientCode: 'ING-TOM-SU',
    ingredientName: 'Tôm sú tươi',
    unit: 'kg',
    quantityChange: -2.5,
    reason: 'Tôm bị hỏng do rò rỉ tủ đông',
    adjustmentCategory: 'SPOILAGE',
    evidenceImageUrl: '/uploads/evidence/spoil-11.png',
    unitCostSnapshot: null,
    estimatedLossAmount: 375000,
    currentIngredientStock: 20,
    approvalStatus: 'PENDING',
    createdByName: 'Nhân viên Bếp',
    reviewedByName: null,
    reviewedAt: null,
    reviewNote: null,
    createdAt: '2026-12-08T10:00:00+07:00',
    ...overrides,
  };
}

describe('Phase 3 (V27) Inventory Spoilage Evidence & Approval UI Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    showToastMock.mockReset();
    mockAuthState = {
      user: { id: 1, fullName: 'Admin BanquetHub', email: 'admin@banquethub.vn', role: 'ROLE_ADMIN' },
      isAuthenticated: true,
      isLoading: false,
    };
  });

  it('EmployeeSpoilageReportsPage validates invalid qty, missing photo, >5MB & bad MIME, and submits valid report', async () => {
    mockAuthState.user = { id: 2, fullName: 'Nhân viên Bếp', email: 'employee@banquethub.vn', role: 'ROLE_EMPLOYEE' };
    vi.spyOn(inventoryService, 'getEmployeeSpoilageReports').mockResolvedValue([makeAdjustment()]);
    vi.spyOn(inventoryService, 'getEmployeeInventoryIngredients').mockResolvedValue([makeIngredient()]);
    const uploadSpy = vi
      .spyOn(inventoryService, 'uploadEvidenceImage')
      .mockResolvedValue({ url: '/uploads/evidence/uploaded.jpg', fileName: 'uploaded.jpg', size: 1024 });
    const createSpy = vi
      .spyOn(inventoryService, 'createEmployeeSpoilageReport')
      .mockResolvedValue(makeAdjustment({ id: 12, code: 'DC-000012' }));

    const { container } = render(
      <MemoryRouter>
        <EmployeeSpoilageReportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('DC-000011')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Lập phiếu báo hỏng/i }));

    // 1. Gửi khi số lượng = 0 -> chặn ở client, không gọi API
    fireEvent.change(screen.getByLabelText(/Số lượng hư hỏng cần hủy/i), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi phiếu chờ duyệt/i }));
    expect(showToastMock).toHaveBeenCalledWith(expect.stringMatching(/số lượng nguyên liệu hỏng/i), 'error');
    expect(createSpy).not.toHaveBeenCalled();

    // 2. Nhập số lượng hợp lệ & lý do nhưng chưa upload ảnh -> chặn bắt buộc ảnh
    fireEvent.change(screen.getByLabelText(/Số lượng hư hỏng cần hủy/i), { target: { value: '2.5' } });
    fireEvent.change(screen.getByLabelText(/Nguyên nhân hư hỏng/i), { target: { value: 'Ôi thiu sau sự cố điện' } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi phiếu chờ duyệt/i }));
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('ảnh minh chứng'), 'error');
    expect(createSpy).not.toHaveBeenCalled();

    // 3. Upload tệp sai MIME (application/pdf) -> chặn không gọi upload API
    const fileInput = document.getElementById('emp-spoil-photo') as HTMLInputElement;
    const badMime = new File(['abc'], 'bad.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [badMime] } });
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('JPG, PNG, WEBP hoặc GIF'), 'error');
    expect(uploadSpy).not.toHaveBeenCalled();

    // 4. Upload tệp vượt 5MB -> chặn không gọi upload API
    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 100)], 'huge.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [oversized] } });
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('5MB'), 'error');
    expect(uploadSpy).not.toHaveBeenCalled();

    // 5. Upload ảnh hợp lệ -> preview hiện ra và submit tạo phiếu với quantityChange = -2.5
    const validImg = new File([new Uint8Array([1, 2, 3])], 'proof.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [validImg] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText('/uploads/evidence/uploaded.jpg')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Gửi phiếu chờ duyệt/i }));
    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        ingredientId: 101,
        quantityChange: -2.5,
        reason: 'Ôi thiu sau sự cố điện',
        adjustmentCategory: 'SPOILAGE',
        evidenceImageUrl: '/uploads/evidence/uploaded.jpg',
      });
    });
    expect(container).toBeTruthy();
  });

  it('AdminIngredientsInventoryPage shows pending banner, approves & rejects PENDING spoilage with mandatory note', async () => {
    vi.spyOn(inventoryService, 'getInventoryIngredients').mockResolvedValue([makeIngredient()]);
    vi.spyOn(inventoryService, 'getAdjustments').mockResolvedValue([makeAdjustment()]);
    vi.spyOn(inventoryService, 'getPendingAdjustmentsCount').mockResolvedValue(1);
    const approveSpy = vi
      .spyOn(inventoryService, 'approveAdjustment')
      .mockResolvedValue(makeAdjustment({ approvalStatus: 'APPROVED', unitCostSnapshot: 150000 }));
    const rejectSpy = vi
      .spyOn(inventoryService, 'rejectAdjustment')
      .mockResolvedValue(makeAdjustment({ approvalStatus: 'REJECTED', reviewNote: 'Ảnh không rõ' }));

    render(
      <MemoryRouter>
        <AdminIngredientsInventoryPage />
      </MemoryRouter>
    );

    // Banner thông báo phiếu báo hỏng chờ duyệt xuất hiện
    await waitFor(() => {
      expect(screen.getByText(/Có 1 phiếu báo hỏng nguyên liệu đang chờ Admin kiểm ảnh và duyệt/i)).toBeInTheDocument();
    });

    // Chuyển sang tab Hàng chờ duyệt
    fireEvent.click(screen.getByRole('button', { name: /Xem hàng chờ duyệt/i }));

    await waitFor(() => {
      expect(screen.getByText('DC-000011')).toBeInTheDocument();
    });

    // Kiểm tra Từ chối khi bỏ trống lý do -> bị chặn ở UI
    fireEvent.click(screen.getByRole('button', { name: /^Từ chối$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận từ chối/i }));
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('lý do từ chối'), 'error');
    expect(rejectSpy).not.toHaveBeenCalled();

    // Nhập lý do từ chối hợp lệ -> gọi API
    fireEvent.change(screen.getByLabelText(/Ghi chú duyệt/i), { target: { value: 'Ảnh mờ không xác minh được' } });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận từ chối/i }));
    await waitFor(() => {
      expect(rejectSpy).toHaveBeenCalledWith(11, { reviewNote: 'Ảnh mờ không xác minh được' });
    });

    // Bấm Duyệt
    fireEvent.click(screen.getByRole('button', { name: /^Duyệt$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận duyệt & Trừ kho/i }));
    await waitFor(() => {
      expect(approveSpy).toHaveBeenCalledWith(11, { reviewNote: undefined });
    });
  });

  it('AdminIngredientsInventoryPage modal enforces SPOILAGE negative qty & evidence photo before submit', async () => {
    vi.spyOn(inventoryService, 'getInventoryIngredients').mockResolvedValue([makeIngredient()]);
    vi.spyOn(inventoryService, 'getAdjustments').mockResolvedValue([]);
    vi.spyOn(inventoryService, 'getPendingAdjustmentsCount').mockResolvedValue(0);
    const adjustSpy = vi.spyOn(inventoryService, 'adjustStock');

    render(
      <MemoryRouter>
        <AdminIngredientsInventoryPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Tôm sú tươi')).toBeInTheDocument();
    });

    // Mở hộp thoại điều chỉnh trên dòng nguyên liệu
    fireEvent.click(screen.getByTitle(/Điều chỉnh tồn kho hoặc báo hỏng có ảnh/i));
    fireEvent.click(screen.getByRole('button', { name: /^Báo hỏng có ảnh$/i }));

    // Nhập số dương (+3) -> phải báo lỗi vì SPOILAGE chỉ cho phép số âm
    fireEvent.change(screen.getByPlaceholderText('VD: -2.5'), { target: { value: '3' } });
    fireEvent.change(screen.getByPlaceholderText(/Kiểm kê định kỳ/i), { target: { value: 'Test số dương' } });
    fireEvent.click(screen.getByRole('button', { name: /Tạo Phiếu Chờ Duyệt/i }));
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('số lượng âm'), 'error');
    expect(adjustSpy).not.toHaveBeenCalled();

    // Nhập số âm làm tồn < 0 (-50 < 20) -> phải báo lỗi tồn âm
    fireEvent.change(screen.getByPlaceholderText('VD: -2.5'), { target: { value: '-50' } });
    fireEvent.click(screen.getByRole('button', { name: /Tạo Phiếu Chờ Duyệt/i }));
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('tồn kho âm'), 'error');
    expect(adjustSpy).not.toHaveBeenCalled();

    // Nhập số âm hợp lệ (-2) nhưng chưa có ảnh -> chặn
    fireEvent.change(screen.getByPlaceholderText('VD: -2.5'), { target: { value: '-2' } });
    fireEvent.click(screen.getByRole('button', { name: /Tạo Phiếu Chờ Duyệt/i }));
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('ảnh minh chứng'), 'error');
    expect(adjustSpy).not.toHaveBeenCalled();
  });

  it('AdminIngredientsInventoryPage happy path creates SPOILAGE via modal after photo upload', async () => {
    vi.spyOn(inventoryService, 'getInventoryIngredients').mockResolvedValue([makeIngredient()]);
    vi.spyOn(inventoryService, 'getAdjustments').mockResolvedValue([]);
    vi.spyOn(inventoryService, 'getPendingAdjustmentsCount').mockResolvedValue(0);
    const uploadSpy = vi
      .spyOn(inventoryService, 'uploadEvidenceImage')
      .mockResolvedValue({ url: '/uploads/evidence/admin-proof.jpg', fileName: 'admin-proof.jpg', size: 512 });
    const adjustSpy = vi
      .spyOn(inventoryService, 'adjustStock')
      .mockResolvedValue(makeAdjustment({ id: 21, code: 'DC-000021', quantityChange: -3, approvalStatus: 'PENDING' }));

    render(
      <MemoryRouter>
        <AdminIngredientsInventoryPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Tôm sú tươi')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle(/Điều chỉnh tồn kho hoặc báo hỏng có ảnh/i));
    fireEvent.click(screen.getByRole('button', { name: /^Báo hỏng có ảnh$/i }));
    fireEvent.change(screen.getByPlaceholderText('VD: -2.5'), { target: { value: '-3' } });
    fireEvent.change(screen.getByPlaceholderText(/Kiểm kê định kỳ/i), { target: { value: 'Hàng bốc mùi tủ mát' } });

    const fileInput = document.getElementById('admin-adjust-evidence-input') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File([new Uint8Array([1, 2, 3])], 'admin-proof.jpg', { type: 'image/jpeg' })] },
    });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Tạo Phiếu Chờ Duyệt/i }));
    await waitFor(() => {
      expect(adjustSpy).toHaveBeenCalledWith({
        ingredientId: 101,
        quantityChange: -3,
        reason: 'Hàng bốc mùi tủ mát',
        adjustmentCategory: 'SPOILAGE',
        evidenceImageUrl: '/uploads/evidence/admin-proof.jpg',
      });
    });
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining('DC-000021'), 'success');
  });

  it('AdminIngredientsInventoryPage filters adjustments tab and previews evidence image modal', async () => {
    vi.spyOn(inventoryService, 'getInventoryIngredients').mockResolvedValue([makeIngredient()]);
    const getAdjustmentsSpy = vi.spyOn(inventoryService, 'getAdjustments').mockResolvedValue([
      makeAdjustment({
        id: 15,
        code: 'DC-000015',
        approvalStatus: 'APPROVED',
        unitCostSnapshot: 150000,
        estimatedLossAmount: 375000,
        reviewedByName: 'Admin',
        reviewNote: 'Đã xác nhận ảnh',
      }),
    ]);
    vi.spyOn(inventoryService, 'getPendingAdjustmentsCount').mockResolvedValue(0);

    render(
      <MemoryRouter>
        <AdminIngredientsInventoryPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Tôm sú tươi')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Phiếu báo hỏng & Điều chỉnh/i }));

    await waitFor(() => {
      expect(screen.getByText('DC-000015')).toBeInTheDocument();
    });

    // Kiểm tra bộ lọc trạng thái và phân loại gọi lại service đúng tham số
    fireEvent.change(screen.getByLabelText('Lọc trạng thái duyệt'), { target: { value: 'APPROVED' } });
    fireEvent.change(screen.getByLabelText('Lọc loại điều chỉnh'), { target: { value: 'RECEIPT_CANCEL_LOSS' } });

    await waitFor(() => {
      expect(getAdjustmentsSpy).toHaveBeenCalledWith({
        approvalStatus: 'APPROVED',
        category: 'RECEIPT_CANCEL_LOSS',
      });
    });

    // Mở và đóng modal xem ảnh minh chứng
    fireEvent.click(screen.getByRole('button', { name: /Xem ảnh/i }));
    expect(screen.getByText('Ảnh minh chứng nguyên liệu hư hỏng')).toBeInTheDocument();
    expect(screen.getByAltText('Ảnh minh chứng báo hỏng')).toHaveAttribute('src', '/uploads/evidence/spoil-11.png');
  });

  it('EmployeeSpoilageReportsPage shows REJECTED feedback, opens photo preview, and surfaces server upload failure', async () => {
    mockAuthState.user = { id: 2, fullName: 'Nhân viên Bếp', email: 'employee@banquethub.vn', role: 'ROLE_EMPLOYEE' };
    vi.spyOn(inventoryService, 'getEmployeeSpoilageReports').mockResolvedValue([
      makeAdjustment({
        id: 18,
        code: 'DC-000018',
        approvalStatus: 'REJECTED',
        reviewedByName: 'Quản trị viên',
        reviewNote: 'Ảnh không rõ số lô hàng',
      }),
    ]);
    vi.spyOn(inventoryService, 'getEmployeeInventoryIngredients').mockResolvedValue([makeIngredient()]);
    vi.spyOn(inventoryService, 'uploadEvidenceImage').mockRejectedValue(new Error('Dung lượng vượt quá 5MB từ máy chủ'));

    render(
      <MemoryRouter>
        <EmployeeSpoilageReportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('DC-000018')).toBeInTheDocument();
      expect(screen.getByText('Bị từ chối')).toBeInTheDocument();
      expect(screen.getByText('Ảnh không rõ số lô hàng')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Xem ảnh/i }));
    expect(screen.getByText('Ảnh minh chứng nguyên liệu hư hỏng')).toBeInTheDocument();

    // Thử upload lỗi trả về từ server -> hiện toast lỗi sạch sẽ
    fireEvent.click(screen.getByRole('button', { name: /Lập phiếu báo hỏng/i }));
    const fileInput = document.getElementById('emp-spoil-photo') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File([new Uint8Array([1, 2])], 'ok.png', { type: 'image/png' })] },
    });

    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith('Dung lượng vượt quá 5MB từ máy chủ', 'error');
    });
  });
});
