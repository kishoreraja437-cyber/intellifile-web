import React from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import type { PriorityKey } from '../../types';

export type BadgeVariant = 'aqua' | 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const BADGE_VARIANT_MAP: Record<BadgeVariant, string> = {
  aqua: 'bg-[var(--container)]/75 text-[var(--primary-dark)] border-[var(--border-strong)]',
  neutral: 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border-[var(--border)]',
  success: 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]',
  warning: 'bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning-border)]',
  danger: 'bg-[var(--danger-bg)] text-[var(--danger)] border-[var(--danger-border)]',
  info: 'bg-[var(--info-bg)] text-[var(--info)] border-[var(--info-border)]',
};

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

/**
 * Compact pill badge for status labels, document tags, and workspace metadata.
 */
export function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap ${BADGE_VARIANT_MAP[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

const PRIORITY_CONFIG: Record<
  PriorityKey,
  { label: string; badgeSrc: string; styleClass: string }
> = {
  IMPORTANT: {
    label: 'High',
    badgeSrc: '/assets/priority_badge_important.png',
    styleClass:
      'text-[var(--priority-high-text)] bg-[var(--priority-high-bg)] border-[var(--priority-high-border)]',
  },
  NORMAL: {
    label: 'Medium',
    badgeSrc: '/assets/priority_badge_normal.png',
    styleClass:
      'text-[var(--priority-medium-text)] bg-[var(--priority-medium-bg)] border-[var(--priority-medium-border)]',
  },
  LOW: {
    label: 'Low',
    badgeSrc: '/assets/priority_badge_low.png',
    styleClass:
      'text-[var(--priority-low-text)] bg-[var(--priority-low-bg)] border-[var(--priority-low-border)]',
  },
};

/**
 * Renders Android priority keys (IMPORTANT / NORMAL / LOW / null) using the web standard
 * labels: High, Medium, Low, or Unassigned.
 */
export function PriorityBadge({ priority }: { priority: PriorityKey | null }) {
  if (!priority) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
        Unassigned
      </span>
    );
  }

  const config = PRIORITY_CONFIG[priority];

  return (
    <span
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 ${config.styleClass}`}
    >
      <img src={config.badgeSrc} alt="" className="w-3.5 h-3.5 shrink-0 object-contain" />
      <span>{config.label}</span>
    </span>
  );
}

const FORMAT_ASSET_MAP: Record<string, { label: string; src: string }> = {
  PDF: { label: 'PDF', src: '/assets/pdf.png' },
  DOC: { label: 'DOC', src: '/assets/doc.png' },
  DOCX: { label: 'DOCX', src: '/assets/doc.png' },
  PPT: { label: 'PPT', src: '/assets/ppt.png' },
  PPTX: { label: 'PPTX', src: '/assets/ppt.png' },
};

/**
 * Document file format icon badge backed by official Android format assets for PDF/DOC/PPT
 * and Lucide fallback icons for spreadsheets and other files.
 */
export function FileFormatBadge({ format, compact = false }: { format: string; compact?: boolean }) {
  const normalized = format.trim().toUpperCase();
  const asset = FORMAT_ASSET_MAP[normalized];
  const isSpreadsheet = normalized === 'XLS' || normalized === 'XLSX' || normalized === 'CSV';

  return (
    <div className="inline-flex items-center gap-2">
      <div className="w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] flex items-center justify-center shrink-0">
        {asset ? (
          <img src={asset.src} alt={asset.label} className="w-5 h-5 object-contain" />
        ) : isSpreadsheet ? (
          <FileSpreadsheet className="w-4 h-4 text-[var(--success)]" />
        ) : (
          <FileText className="w-4 h-4 text-[var(--primary-dark)]" />
        )}
      </div>
      {!compact && (
        <span className="text-xs font-bold tracking-wide text-[var(--text-muted)]">
          {normalized || 'FILE'}
        </span>
      )}
    </div>
  );
}
