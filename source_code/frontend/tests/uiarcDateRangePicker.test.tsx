import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  DateRangePicker,
  parseIsoDateRange,
  toIsoDateString,
} from '@/components/arc/date-range-picker/date-range-picker';
import { AdminStockReceiptsPage } from '@/pages/admin/AdminStockReceiptsPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminExpensesPage } from '@/pages/admin/AdminExpensesPage';
import { AdminStockMovementsPage } from '@/pages/admin/AdminStockMovementsPage';
import { ReportDateFilter } from '@/components/ReportDateFilter';
import { inventoryService } from '@/services/inventoryService';
import { supplierService } from '@/services/supplierService';
import { orderService } from '@/services/orderService';
import { expenseService } from '@/services/expenseService';
import { ToastProvider } from '@/app/ToastContext';

describe('@uiarc/date-range-picker & BanquetHub Admin portal integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('converts YYYY-MM-DD strings without UTC drift and rejects invalid calendar dates', () => {
    const range = parseIsoDateRange('2026-11-16', '2026-12-15');
    expect(range).not.toBeNull();
    expect(toIsoDateString(range!.start)).toBe('2026-11-16');
    expect(toIsoDateString(range!.end)).toBe('2026-12-15');

    const reversed = parseIsoDateRange('2026-12-20', '2026-12-01');
    expect(toIsoDateString(reversed!.start)).toBe('2026-12-01');
    expect(toIsoDateString(reversed!.end)).toBe('2026-12-20');

    expect(parseIsoDateRange('2026-02-31', '2026-03-01')).not.toBeNull();
    expect(parseIsoDateRange('2026-02-31', '')).toBeNull();
  });

  it('opens DateRangePicker dialog, picks a custom range, cancels draft, and applies confirmed dates', async () => {
    const onChange = vi.fn();
    render(
      <DateRangePicker
        label="Khoảng ngày nhập kho"
        placeholder="Chọn khoảng ngày nhập"
        defaultValue={{ start: new Date(2026, 11, 1), end: new Date(2026, 11, 5) }}
        onChange={onChange}
      />
    );

    const trigger = screen.getByRole('button', { name: /Khoảng ngày nhập kho/i });
    expect(trigger).toHaveAttribute('aria-label', 'Khoảng ngày nhập kho: 01/12/2026 – 05/12/2026');

    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Khoảng ngày nhập kho' });

    expect(within(dialog).getAllByText('T2').length).toBeGreaterThan(0);
    expect(within(dialog).getAllByText('CN').length).toBeGreaterThan(0);

    fireEvent.click(dialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-10"]')!);
    fireEvent.click(dialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-16"]')!);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Hủy' }));
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(trigger);
    const dialog2 = await screen.findByRole('dialog', { name: 'Khoảng ngày nhập kho' });
    fireEvent.click(dialog2.querySelector<HTMLButtonElement>('button[data-date="2026-12-10"]')!);
    fireEvent.click(dialog2.querySelector<HTMLButtonElement>('button[data-date="2026-12-16"]')!);
    fireEvent.click(within(dialog2).getByRole('button', { name: 'Áp dụng' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    const committed = onChange.mock.calls[0]![0];
    expect(toIsoDateString(committed.start)).toBe('2026-12-10');
    expect(toIsoDateString(committed.end)).toBe('2026-12-16');

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Khoảng ngày nhập kho: 10/12/2026 – 16/12/2026' })
      ).toBeInTheDocument();
    });
  });

  it('AdminStockReceiptsPage replaces native date inputs with DateRangePicker, filters API calls, and resets cleanly', async () => {
    vi.spyOn(supplierService, 'getSuppliers').mockResolvedValue([
      {
        id: 1,
        code: 'NCC-0001',
        name: 'Công ty TNHH Hải Sản Tươi Sống Vũng Tàu',
        phone: '0903112233',
        active: true,
      } as any,
    ]);

    const getReceiptsSpy = vi.spyOn(inventoryService, 'getStockReceipts').mockResolvedValue([
      {
        id: 102,
        code: 'PN-000002',
        supplierId: 1,
        supplierName: 'Công ty TNHH Hải Sản Tươi Sống Vũng Tàu',
        supplierPhone: '0903112233',
        receiptDate: '2026-12-01',
        totalAmount: 34950000,
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
      } as any,
      {
        id: 103,
        code: 'PNK-DEMO-003',
        supplierId: 4,
        supplierName: 'Công Ty Cổ Phần Nông Sản Xanh Mekong Quốc Tế',
        supplierPhone: '0930302252',
        receiptDate: '2026-11-30',
        totalAmount: 14400000,
        status: 'CONFIRMED',
        paymentStatus: 'PARTIALLY_PAID',
      } as any,
    ]);

    const { container } = render(
      <MemoryRouter initialEntries={['/admin/inventory/receipts']}>
        <ToastProvider>
          <AdminStockReceiptsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(container.querySelectorAll('input[type="date"]').length).toBe(0);

    await waitFor(() => {
      const table = screen.getByRole('table');
      expect(within(table).getByText('PN-000002')).toBeInTheDocument();
      expect(within(table).getByText('Thanh toán một phần')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Khoảng ngày nhập kho: Chọn khoảng ngày nhập' })
    );
    const dialog = await screen.findByRole('dialog', { name: 'Khoảng ngày nhập kho' });
    fireEvent.click(within(dialog).getByRole('button', { name: '7 ngày qua' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Áp dụng' }));

    await waitFor(() => {
      const latestCall = getReceiptsSpy.mock.calls.at(-1)?.[0];
      expect(latestCall?.fromDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(latestCall?.toDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    fireEvent.click(await screen.findByRole('button', { name: /Xóa bộ lọc/i }));

    await waitFor(() => {
      const latestCall = getReceiptsSpy.mock.calls.at(-1)?.[0];
      expect(latestCall?.fromDate).toBeUndefined();
      expect(latestCall?.toDate).toBeUndefined();
    });
  });

  it('AdminOrdersPage filters event dates with +07:00 boundaries via DateRangePicker and resets cleanly', async () => {
    const ordersSpy = vi.spyOn(orderService, 'getAdminOrders').mockResolvedValue({
      content: [],
      totalPages: 0,
      totalElements: 0,
      number: 0,
      size: 10,
    } as any);
    vi.spyOn(orderService, 'getAdminCancellationRequests').mockResolvedValue({
      content: [],
      totalPages: 0,
      totalElements: 0,
      number: 0,
      size: 50,
    } as any);

    const { container } = render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <AdminOrdersPage />
      </MemoryRouter>
    );

    expect(container.querySelectorAll('input[type="date"]').length).toBe(0);

    const trigger = await screen.findByRole('button', {
      name: 'Khoảng ngày tổ chức: Chọn khoảng ngày tiệc',
    });
    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: 'Khoảng ngày tổ chức' });
    fireEvent.click(dialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-10"]')!);
    fireEvent.click(dialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-15"]')!);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Áp dụng' }));

    await waitFor(() => {
      expect(ordersSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          fromDate: '2026-12-10T00:00:00+07:00',
          toDate: '2026-12-15T23:59:59.999999+07:00',
        })
      );
    });

    fireEvent.click(await screen.findByRole('button', { name: /Xóa bộ lọc/i }));
    await waitFor(() => {
      expect(ordersSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ fromDate: undefined, toDate: undefined })
      );
    });
  });

  it('AdminExpensesPage & AdminStockMovementsPage replace filter date inputs with DateRangePicker and apply date bounds', async () => {
    const expensesSpy = vi.spyOn(expenseService, 'getExpenses').mockResolvedValue({
      success: true,
      message: 'OK',
      data: { content: [], totalElements: 0, totalPages: 1, number: 0 },
      timestamp: '2026-12-16T08:00:00Z',
    });
    const summarySpy = vi.spyOn(expenseService, 'getExpenseSummary').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        totalExpenses: 46950000,
        totalPaid: 33000000,
        totalUnpaid: 13950000,
        totalCount: 7,
        breakdownByCategory: [],
      },
      timestamp: '2026-12-16T08:00:00Z',
    });

    const expView = render(
      <MemoryRouter initialEntries={['/admin/expenses']}>
        <AdminExpensesPage />
      </MemoryRouter>
    );

    // Filter bar has zero <input type="date"> while modal is closed
    expect(expView.container.querySelectorAll('input[type="date"]').length).toBe(0);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Khoảng ngày chi phí: Chọn khoảng ngày chi' })
    );
    const expDialog = await screen.findByRole('dialog', { name: 'Khoảng ngày chi phí' });
    fireEvent.click(expDialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-01"]')!);
    fireEvent.click(expDialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-16"]')!);
    fireEvent.click(within(expDialog).getByRole('button', { name: 'Áp dụng' }));

    await waitFor(() => {
      expect(expensesSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ startDate: '2026-12-01', endDate: '2026-12-16' })
      );
      expect(summarySpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ startDate: '2026-12-01', endDate: '2026-12-16' })
      );
    });
    expView.unmount();

    // AdminStockMovementsPage
    vi.spyOn(inventoryService, 'getInventoryIngredients').mockResolvedValue([]);
    const movementsSpy = vi.spyOn(inventoryService, 'getStockMovementsPaged').mockResolvedValue({
      items: [],
      totalCount: 0,
      totalPages: 1,
      page: 0,
      size: 20,
    } as any);

    const movView = render(
      <MemoryRouter initialEntries={['/admin/inventory/movements']}>
        <ToastProvider>
          <AdminStockMovementsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(movView.container.querySelectorAll('input[type="date"]').length).toBe(0);

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Khoảng ngày biến động: Chọn khoảng ngày tra cứu',
      })
    );
    const movDialog = await screen.findByRole('dialog', { name: 'Khoảng ngày biến động' });
    fireEvent.click(movDialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-05"]')!);
    fireEvent.click(movDialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-10"]')!);
    fireEvent.click(within(movDialog).getByRole('button', { name: 'Áp dụng' }));

    await waitFor(() => {
      expect(movementsSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          fromTime: '2026-12-05T00:00:00+07:00',
          toTime: '2026-12-11T00:00:00+07:00',
        })
      );
    });
  });

  it('ReportDateFilter syncs quick presets and DateRangePicker custom selections without native date inputs', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <ReportDateFilter startDate="2026-12-01" endDate="2026-12-16" onChange={onChange} />
    );

    expect(container.querySelectorAll('input[type="date"]').length).toBe(0);

    const pickerTrigger = screen.getByRole('button', {
      name: 'Khoảng ngày báo cáo: 01/12/2026 – 16/12/2026',
    });
    fireEvent.click(pickerTrigger);

    const dialog = await screen.findByRole('dialog', { name: 'Khoảng ngày báo cáo' });
    fireEvent.click(dialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-08"]')!);
    fireEvent.click(dialog.querySelector<HTMLButtonElement>('button[data-date="2026-12-15"]')!);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Áp dụng' }));

    expect(onChange).toHaveBeenCalledWith({
      startDate: '2026-12-08',
      endDate: '2026-12-15',
    });
  });
});
