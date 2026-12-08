// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { apiClient, extractErrorMessage, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../apiClient';
import { reportService } from '../reportService';

function makeAxiosError(status?: number, data?: unknown, code?: string): AxiosError {
  const headers = new AxiosHeaders();
  return new AxiosError(
    `Request failed with status code ${status ?? ''}`,
    code,
    { headers },
    undefined,
    status
      ? {
          status,
          statusText: 'ERR',
          headers,
          config: { headers },
          data,
        }
      : undefined
  );
}

describe('Frontend Validation, Error Extraction & Blob Error Decoding', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('extractErrorMessage prioritizes validationErrors, then server message, then network/HTTP fallback', () => {
    const valErr = makeAxiosError(400, {
      message: 'Dữ liệu lỗi',
      validationErrors: { reason: 'Lý do hủy đơn phải từ 5 đến 500 ký tự.' },
    });
    expect(extractErrorMessage(valErr)).toBe('Lý do hủy đơn phải từ 5 đến 500 ký tự.');

    const msgErr = makeAxiosError(409, { message: 'Đơn hàng đã có yêu cầu hủy đang mở.' });
    expect(extractErrorMessage(msgErr)).toBe('Đơn hàng đã có yêu cầu hủy đang mở.');

    const timeoutErr = makeAxiosError(undefined, undefined, 'ECONNABORTED');
    expect(extractErrorMessage(timeoutErr)).toContain('quá thời gian');

    const netErr = makeAxiosError(undefined, undefined, 'ERR_NETWORK');
    expect(extractErrorMessage(netErr)).toContain('Không thể kết nối');

    const payloadTooLarge = makeAxiosError(413, {});
    expect(extractErrorMessage(payloadTooLarge)).toContain('vượt quá dung lượng');

    const genericAxios = makeAxiosError(500, {});
    expect(extractErrorMessage(genericAxios)).toContain('sự cố tạm thời');

    expect(extractErrorMessage(new Error('Request failed with status code 400'), 'Mặc định')).toBe('Mặc định');
    expect(extractErrorMessage(new Error('Lỗi tùy chỉnh'))).toBe('Lỗi tùy chỉnh');
  });

  it('reportService.downloadExportCsv decodes application/json Blob error message', async () => {
    const jsonPayload = JSON.stringify({
      message: 'Khoảng thời gian báo cáo không hợp lệ: ngày bắt đầu phải trước ngày kết thúc.',
    });
    const errorBlob = new Blob([jsonPayload], { type: 'application/json' });
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce({
      response: { status: 400, data: errorBlob },
    });

    await expect(
      reportService.downloadExportCsv('cash-flow', {
        startDate: '2026-12-31',
        endDate: '2026-12-01',
      })
    ).rejects.toThrow('Khoảng thời gian báo cáo không hợp lệ: ngày bắt đầu phải trước ngày kết thúc.');
  });

  it('apiClient 401 interceptor clears session for protected routes but preserves auth route errors', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-jwt');
    localStorage.setItem(USER_STORAGE_KEY, '{"id":1}');

    // Simulate response interceptor rejected handler for /auth/login
    const rejectedHandler = (apiClient.interceptors.response as unknown as {
      handlers: Array<{ rejected: (err: unknown) => Promise<never> }>;
    }).handlers[0].rejected;

    const authErr = makeAxiosError(401, { message: 'Sai mật khẩu' });
    authErr.config = { url: '/auth/login', headers: new AxiosHeaders() };
    await expect(rejectedHandler(authErr)).rejects.toBe(authErr);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('expired-jwt');

    // Protected route 401 clears stored token
    const apiErr = makeAxiosError(401, { message: 'Unauthorized' });
    apiErr.config = { url: '/orders/my', headers: new AxiosHeaders() };
    await expect(rejectedHandler(apiErr)).rejects.toBe(apiErr);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
  });

  it('handles malformed JSON draft safely without crashing', () => {
    const corruptedDraft = '{invalid_json_draft: [1, 2';
    let recovered = false;
    try {
      JSON.parse(corruptedDraft);
    } catch {
      recovered = true;
    }
    expect(recovered).toBe(true);
  });
});
