import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { userService } from '@/services/userService';

const showToastMock = vi.fn();

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 1, fullName: 'Admin', email: 'admin@banquethub.vn', role: 'ROLE_ADMIN', active: true },
  }),
}));

vi.mock('@/services/userService', () => ({
  userService: {
    getUsers: vi.fn(),
    getUnlinkedEmployees: vi.fn(),
    updateUserStatus: vi.fn(),
    getLockSchedules: vi.fn(),
    createLockSchedule: vi.fn(),
    cancelLockSchedule: vi.fn(),
  },
}));

describe('Phase 6 (V30): Admin User Lock Schedules UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(userService.getUnlinkedEmployees).mockResolvedValue([]);
    vi.mocked(userService.getUsers).mockResolvedValue({
      content: [
        {
          id: 25,
          fullName: 'Khách Hàng Test',
          email: 'khach@example.com',
          phone: '0901234567',
          role: 'ROLE_USER',
          active: true,
          createdAt: '2026-12-01T10:00:00+07:00',
          updatedAt: '2026-12-01T10:00:00+07:00',
          orderCount: 1,
          activeLockSchedule: {
            id: 77,
            userId: 25,
            actionType: 'LOCK_AND_OPTIONAL_UNLOCK',
            scheduledLockAt: '2026-12-20T09:00:00+07:00',
            scheduledUnlockAt: '2026-12-21T09:00:00+07:00',
            status: 'PENDING',
            reason: 'Tạm khóa bảo trì',
            createdAt: '2026-12-10T09:00:00+07:00',
            updatedAt: '2026-12-10T09:00:00+07:00',
          },
        },
      ],
      totalElements: 1,
      totalPages: 1,
      size: 10,
      number: 0,
    });
    vi.mocked(userService.getLockSchedules).mockResolvedValue([
      {
        id: 77,
        userId: 25,
        actionType: 'LOCK_AND_OPTIONAL_UNLOCK',
        scheduledLockAt: '2026-12-20T09:00:00+07:00',
        scheduledUnlockAt: '2026-12-21T09:00:00+07:00',
        status: 'PENDING',
        reason: 'Tạm khóa bảo trì',
        createdAt: '2026-12-10T09:00:00+07:00',
        updatedAt: '2026-12-10T09:00:00+07:00',
      },
    ]);
    vi.mocked(userService.createLockSchedule).mockResolvedValue({
      id: 78,
      userId: 25,
      actionType: 'LOCK_AND_OPTIONAL_UNLOCK',
      scheduledLockAt: '2026-12-22T09:00:00+07:00',
      status: 'PENDING',
      createdAt: '2026-12-10T09:00:00+07:00',
      updatedAt: '2026-12-10T09:00:00+07:00',
    });
    vi.mocked(userService.cancelLockSchedule).mockResolvedValue({
      id: 77,
      userId: 25,
      actionType: 'LOCK_AND_OPTIONAL_UNLOCK',
      scheduledLockAt: '2026-12-20T09:00:00+07:00',
      status: 'CANCELLED',
      createdAt: '2026-12-10T09:00:00+07:00',
      updatedAt: '2026-12-10T09:00:00+07:00',
    });
  });

  it('displays active lock schedule badge, creates scheduled lock and cancels existing schedule', async () => {
    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Khách Hàng Test')).toBeInTheDocument();
      expect(screen.getByText('Có lịch hẹn')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle('Khóa tài khoản này'));

    await waitFor(() => {
      expect(screen.getByText('Khóa tài khoản & Lịch tự động')).toBeInTheDocument();
      expect(screen.getByText('PENDING')).toBeInTheDocument();
    });

    // Cancel existing schedule
    fireEvent.click(screen.getByRole('button', { name: 'Hủy lịch' }));
    await waitFor(() => {
      expect(userService.cancelLockSchedule).toHaveBeenCalledWith(25, 77);
    });

    // Switch to scheduled lock mode and validate required timestamp
    fireEvent.click(screen.getByRole('button', { name: 'Đặt lịch khóa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu lịch hẹn' }));
    expect(showToastMock).toHaveBeenCalledWith('Vui lòng chọn thời điểm hẹn khóa tài khoản.', 'error');

    const lockInput = screen.getByLabelText('Thời điểm hẹn khóa *') as HTMLInputElement;
    fireEvent.change(lockInput, { target: { value: '2026-12-22T09:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu lịch hẹn' }));

    await waitFor(() => {
      expect(userService.createLockSchedule).toHaveBeenCalledWith(
        25,
        expect.objectContaining({ actionType: 'LOCK_AND_OPTIONAL_UNLOCK' })
      );
    });
  });
});
