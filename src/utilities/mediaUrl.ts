import { APP_CONFIG } from './constants';

/**
 * Rewrites backend-generated media and document URLs (localhost, LAN IPs, devtunnels, ngrok)
 * to route cleanly through the configured API base URL / Vite proxy.
 */
export function resolveBackendMediaUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const cleaned = rawUrl.trim();
  const lower = cleaned.toLowerCase();

  if (
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('10.0.2.2') ||
    lower.includes('devtunnels.ms') ||
    lower.includes('ngrok') ||
    lower.includes('/intellifile_backend/')
  ) {
    const marker = '/intellifile_backend/';
    const idx = lower.indexOf(marker);
    if (idx !== -1) {
      const rel = cleaned.slice(idx + marker.length).replace(/^\/+/, '');
      return `${APP_CONFIG.apiBaseUrl}/${rel}`;
    }
    const uploadsIdx = lower.indexOf('uploads/');
    if (uploadsIdx !== -1) {
      const rel = cleaned.slice(uploadsIdx).replace(/^\/+/, '');
      return `${APP_CONFIG.apiBaseUrl}/${rel}`;
    }
  }

  if (cleaned.startsWith('http://') || cleaned.startsWith('https://') || cleaned.startsWith('blob:')) {
    return cleaned;
  }

  return `${APP_CONFIG.apiBaseUrl}/${cleaned.replace(/^\/+/, '')}`;
}
