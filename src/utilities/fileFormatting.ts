import type { PriorityKey } from '../types';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val >= 10 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}

export function parseSizeToBytes(sizeText?: string): number {
  if (!sizeText) return 0;
  const match = sizeText.trim().match(/^([\d.]+)\s*(B|KB|MB|GB)$/i);
  if (!match) return 0;
  const value = Number.parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  const multipliers: Record<string, number> = {
    B: 1,
    KB: 1024,
    MB: 1024 * 1024,
    GB: 1024 * 1024 * 1024,
  };
  return Math.round(value * (multipliers[unit] ?? 1));
}

export function getPriorityDisplayName(priority: PriorityKey | null | undefined): string {
  if (priority === 'IMPORTANT') return 'High';
  if (priority === 'NORMAL') return 'Medium';
  if (priority === 'LOW') return 'Low';
  return 'Unassigned';
}

export function formatRelativeDate(dateStr?: string): string {
  if (!dateStr) return 'Recently';
  const parsed = new Date(dateStr.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function normalizeFormatLabel(format?: string): string {
  const f = (format ?? '').trim().toUpperCase();
  if (f === 'DOCX') return 'DOC';
  if (f === 'PPTX') return 'PPT';
  return f || 'OTHER';
}
