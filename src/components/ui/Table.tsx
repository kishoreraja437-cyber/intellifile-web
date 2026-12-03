import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { TableSkeleton } from './Skeleton';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  widthClass?: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  getRowKey: (row: T) => string | number;
  loading?: boolean;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

const ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
} as const;

/**
 * Responsive sortable data table for desktop/tablet document workspaces with horizontal scroll fallback.
 */
export function DataTable<T>({
  data,
  columns,
  getRowKey,
  loading = false,
  onRowClick,
  emptyTitle = 'No records available',
  emptyDescription = 'Items matching your filters will appear here.',
}: DataTableProps<T>) {
  const [sortState, setSortState] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col?.sortValue) return data;
    const extract = col.sortValue;
    return [...data].sort((a, b) => {
      const av = extract(a);
      const bv = extract(b);
      if (av < bv) return sortState.dir === 'asc' ? -1 : 1;
      if (av > bv) return sortState.dir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, columns, sortState]);

  const handleSort = (key: string, sortable: boolean) => {
    if (!sortable) return;
    setSortState((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' };
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
  };

  if (loading) {
    return <TableSkeleton rows={5} columns={columns.length} />;
  }

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]">
              {columns.map((col) => {
                const sortable = Boolean(col.sortValue);
                const activeSort = sortState?.key === col.key ? sortState.dir : null;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap ${
                      ALIGN_CLASSES[col.align ?? 'left']
                    } ${col.widthClass ?? ''}`}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key, true)}
                        className="inline-flex items-center gap-1 hover:text-[var(--text)] transition-colors cursor-pointer"
                      >
                        <span>{col.header}</span>
                        {activeSort === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-[var(--primary)]" />
                        ) : activeSort === 'desc' ? (
                          <ArrowDown className="w-3.5 h-3.5 text-[var(--primary)]" />
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {sortedData.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors duration-100 ${
                  onRowClick
                    ? 'cursor-pointer hover:bg-[var(--container)]/35'
                    : 'hover:bg-[var(--surface-subtle)]/70'
                }`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3.5 text-[var(--text)] align-middle ${
                      ALIGN_CLASSES[col.align ?? 'left']
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
