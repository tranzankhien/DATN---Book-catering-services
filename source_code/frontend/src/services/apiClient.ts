import axios, { AxiosError } from 'axios';
import type { ApiErrorResponse } from './types';

export const TOKEN_STORAGE_KEY = 'banquethub_access_token';
export const USER_STORAGE_KEY = 'banquethub_user_profile';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function resolveBackendOrigin(apiBaseUrl: string): string {
  if (!/^https?:\/\//i.test(apiBaseUrl)) {
    return '';
  }
  try {
    const parsed = new URL(apiBaseUrl);
    if (
      typeof window !== 'undefined' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

const backendOrigin = resolveBackendOrigin(baseURL);

function normalizeBackendUploadPaths<T>(payload: T): T {
  if (!backendOrigin || payload === null || payload === undefined) {
    return payload;
  }
  if (typeof payload === 'string') {
    return (payload.startsWith('/uploads/') ? `${backendOrigin}${payload}` : payload) as unknown as T;
  }
  if (typeof payload !== 'object') {
    return payload;
  }
  if (typeof Blob !== 'undefined' && payload instanceof Blob) {
    return payload;
  }
  if (payload instanceof ArrayBuffer) {
    return payload;
  }
  if (Array.isArray(payload)) {
    return payload.map((item) => normalizeBackendUploadPaths(item)) as unknown as T;
  }
  const record = payload as Record<string, unknown>;
  let mutated = false;
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(record)) {
    const original = record[key];
    const next = normalizeBackendUploadPaths(original);
    copy[key] = next;
    if (next !== original) {
      mutated = true;
    }
  }
  return (mutated ? copy : payload) as T;
}

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (backendOrigin && response.data) {
      response.data = normalizeBackendUploadPaths(response.data);
    }
    return response;
  },
  (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint = requestUrl.includes('/auth/');
    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
    return Promise.reject(error);
  }
);

function mapHttpStatusToVietnamese(status?: number): string | null {
  switch (status) {
    case 400:
      return 'Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại thông tin.';
    case 401:
      return 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.';
    case 403:
      return 'Bạn không có quyền thực hiện thao tác này.';
    case 404:
      return 'Không tìm thấy dữ liệu được yêu cầu.';
    case 409:
      return 'Dữ liệu đang xung đột với trạng thái hiện tại. Vui lòng tải lại trang.';
    case 413:
      return 'Tệp tải lên vượt quá dung lượng cho phép.';
    case 429:
      return 'Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại.';
    case 500:
    case 502:
    case 503:
    case 504:
      return 'Hệ thống máy chủ đang bận hoặc gặp sự cố tạm thời. Vui lòng thử lại sau.';
    default:
      return null;
  }
}

export function extractErrorMessage(error: unknown, fallback = 'Đã xảy ra lỗi khi kết nối máy chủ.'): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiErrorResponse>;
    const data = axiosErr.response?.data;
    if (data?.validationErrors) {
      const firstFieldMsg = Object.values(data.validationErrors)[0];
      if (firstFieldMsg) return firstFieldMsg;
    }
    if (data?.message && data.message.trim().length > 0) {
      return data.message;
    }
    if (axiosErr.code === 'ECONNABORTED') {
      return 'Yêu cầu quá thời gian phản hồi. Vui lòng thử lại.';
    }
    if (axiosErr.code === 'ERR_NETWORK') {
      return 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng.';
    }
    const statusMsg = mapHttpStatusToVietnamese(axiosErr.response?.status);
    if (statusMsg) return statusMsg;
    return fallback;
  }
  if (error instanceof Error) {
    const msg = error.message || '';
    if (msg.startsWith('Request failed with status code') || msg === 'Network Error') {
      return fallback;
    }
    return msg || fallback;
  }
  return fallback;
}
