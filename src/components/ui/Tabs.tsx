import React from 'react';

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export interface TabsProps<T extends string = string> {
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Horizontal segmented tab strip adapted for priority filters (All / High / Medium / Low) and views.
 */
export function Tabs<T extends string>({ options, value, onChange, className = '' }: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-nowrap items-center gap-1 max-w-full overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1 ${className}`}
    >
      {options.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer ${
              active
                ? 'bg-[var(--surface)] text-[var(--primary-dark)] shadow-[var(--shadow-xs)] border border-[var(--border)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                  active
                    ? 'bg-[var(--container)] text-[var(--primary-dark)]'
                    : 'bg-[var(--border)]/60 text-[var(--text-muted)]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
