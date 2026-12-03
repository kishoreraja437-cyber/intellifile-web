import React from 'react';
import { FolderOpen } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

/**
 * Centered placeholder state when a list, search query, or folder contains no items.
 */
export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-6 py-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-[var(--container)]/70 border border-[var(--border)] text-[var(--primary-dark)] flex items-center justify-center mb-3">
        {icon ?? <FolderOpen className="w-6 h-6" />}
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)] max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
