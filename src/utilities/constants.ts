import type { PriorityKey } from '../types';

export const APP_CONFIG = {
  appName: import.meta.env.VITE_APP_NAME || 'IntelliFile',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, ''),
  backendTarget: import.meta.env.VITE_BACKEND_TARGET || 'http://localhost/intellifile_backend',
} as const;

export const PRIORITY_LABELS: Record<PriorityKey, 'High' | 'Medium' | 'Low'> = {
  IMPORTANT: 'High',
  NORMAL: 'Medium',
  LOW: 'Low',
};
