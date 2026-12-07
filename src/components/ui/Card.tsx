import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onClick?: () => void;
}

const PADDING_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
} as const;

/**
 * Surface container with IntelliFile border tokens, crisp elevation, and optional interactive hover.
 */
export function Card({
  children,
  className = '',
  padding = 'md',
  interactive = false,
  onClick,
}: CardProps) {
  const interactiveStyles = interactive
    ? 'cursor-pointer hover:border-[var(--primary)] hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200'
    : 'transition-all duration-200';

  return (
    <div
      onClick={onClick}
      className={`animate-card-enter rounded-2xl border-[1.5px] border-[var(--primary)]/65 bg-[var(--surface)] shadow-[var(--shadow-sm)] ${PADDING_MAP[padding]} ${interactiveStyles} ${className}`}
    >
      {children}
    </div>
  );
}

export interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: string;
  accent?: 'aqua' | 'high' | 'medium' | 'low';
  onClick?: () => void;
}

const ACCENT_ICON_MAP = {
  aqua: 'bg-[var(--container)]/70 text-[var(--primary-dark)] border-[var(--border)]',
  high: 'bg-[var(--priority-high-bg)] text-[var(--priority-high-text)] border-[var(--priority-high-border)]',
  medium:
    'bg-[var(--priority-medium-bg)] text-[var(--priority-medium-text)] border-[var(--priority-medium-border)]',
  low: 'bg-[var(--priority-low-bg)] text-[var(--priority-low-text)] border-[var(--priority-low-border)]',
} as const;

/**
 * Compact metric summary card adapted for desktop dashboards and responsive grids.
 */
export function StatCard({
  label,
  value,
  icon,
  trend,
  accent = 'aqua',
  onClick,
}: StatCardProps) {
  return (
    <Card padding="md" interactive={Boolean(onClick)} onClick={onClick}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] truncate">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--text)]">
            {value}
          </p>
          {trend && <p className="mt-1 text-xs text-[var(--text-muted)]">{trend}</p>}
        </div>
        {icon && (
          <div
            className={`shrink-0 w-10 h-10 rounded-xl border flex items-center justify-center ${ACCENT_ICON_MAP[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

export interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

/**
 * Consistent section title block with optional right-aligned toolbar or action link.
 */
export function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text)]">{title}</h2>
        {description && <p className="text-xs sm:text-sm text-[var(--text-muted)]">{description}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}
