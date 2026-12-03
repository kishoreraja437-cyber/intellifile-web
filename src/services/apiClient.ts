import axios, { AxiosError, AxiosHeaders } from 'axios';
import { APP_CONFIG } from '../utilities/constants';

export const TOKEN_STORAGE_KEY = 'intellifile_auth_token';

/**
 * Auth endpoints where HTTP 401 indicates invalid credentials or wrong current password
 * rather than an expired session token.
 */
const CREDENTIAL_AUTH_ENDPOINTS = [
  '/auth/login.php',
  '/auth/signup.php',
  '/auth/forgotpassword.php',
  '/auth/change_password.php',
];

export class ApiError extends Error {
  status?: number;
  isNetworkError: boolean;
  isTimeout: boolean;
  isUnauthorized: boolean;

  constructor(
    message: string,
    options?: {
      status?: number;
      isNetworkError?: boolean;
      isTimeout?: boolean;
      isUnauthorized?: boolean;
    }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status;
    this.isNetworkError = options?.isNetworkError ?? false;
    this.isTimeout = options?.isTimeout ?? false;
    this.isUnauthorized = options?.isUnauthorized ?? false;
  }
}

type SessionExpiredListener = (reason: string) => void;
let sessionExpiredListener: SessionExpiredListener | null = null;
let sessionExpiryNotified = false;

/**
 * Registers a callback invoked once when an authenticated API call returns HTTP 401.
 */
export function registerSessionExpiredHandler(listener: SessionExpiredListener): () => void {
  sessionExpiredListener = listener;
  return () => {
    if (sessionExpiredListener === listener) {
      sessionExpiredListener = null;
    }
  };
}

export function resetSessionExpiryGuard(): void {
  sessionExpiryNotified = false;
}

/**
 * Centralized Axios client configured with environment backend URL, Bearer authentication,
 * browser-safe multipart FormData handling, and normalized error / session-expiry handling.
 * Uses stateless Bearer tokens (withCredentials: false) for compatibility with Apache CORS (*).
 */
export const apiClient = axios.create({
  baseURL: APP_CONFIG.apiBaseUrl,
  timeout: 30000,
  withCredentials: false,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const headers = AxiosHeaders.from(config.headers);
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Let the browser generate multipart/form-data boundaries for FormData payloads.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    headers.delete('Content-Type');
  }

  config.headers = headers;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; error?: string }>) => {
    const status = error.response?.status;
    const requestUrl = (error.config?.url ?? '').toLowerCase();
    const isCredentialCall = CREDENTIAL_AUTH_ENDPOINTS.some((ep) => requestUrl.includes(ep));
    const isTimeout = error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout');
    const isNetworkError = !error.response;

    if (status === 401 && !isCredentialCall) {
      const hasToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
      if (hasToken && !sessionExpiryNotified) {
        sessionExpiryNotified = true;
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        sessionExpiredListener?.('Your session has expired. Please sign in again.');
      }
    }

    const serverMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      (isTimeout
        ? 'Request timed out waiting for the IntelliFile server.'
        : isNetworkError
          ? 'Cannot reach the IntelliFile PHP backend. Verify Apache/XAMPP and your API URL.'
          : error.message || 'Request failed');

    return Promise.reject(
      new ApiError(serverMessage, {
        status,
        isNetworkError,
        isTimeout,
        isUnauthorized: status === 401 && !isCredentialCall,
      })
    );
  }
);
