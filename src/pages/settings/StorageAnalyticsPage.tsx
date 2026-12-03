import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CopyCheck, FileText, HardDrive } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Button,
  Card,
  FileFormatBadge,
  PriorityBadge,
  SectionHeader,
  StatCard,
  StatRowSkeleton,
} from '../../components/ui';
import { documentService } from '../../services/documentService';
import type { DocumentDto, DocumentStatisticsDto } from '../../types';
import { formatBytes, parseSizeToBytes } from '../../utilities/fileFormatting';
import { ROUTES } from '../../utilities/navigation';

export function StorageAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DocumentStatisticsDto | null>(null);
  const [docs, setDocs] = useState<DocumentDto[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([documentService.getStatistics(), documentService.listDocuments()])
      .then(([s, d]) => {
        if (!active) return;
        setStats(s);
        setDocs(d);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalBytes = useMemo(
    () => docs.reduce((sum, doc) => sum + parseSizeToBytes(doc.file_size || doc.size), 0),
    [docs]
  );

  const formatEntries = useMemo(() => {
    const map = stats?.formats ?? {};
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [stats]);

  const largestDocs = useMemo(
    () =>
      [...docs]
        .sort(
          (a, b) =>
            parseSizeToBytes(b.file_size || b.size) - parseSizeToBytes(a.file_size || a.size)
        )
        .slice(0, 5),
    [docs]
  );

  return (
    <MainLayout
      pageTitle="Storage Analytics"
      pageSubtitle="Document format footprint, priority distribution, and largest files"
    >
      <div className="space-y-6">
        {loading ? (
          <StatRowSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Library Size"
              value={formatBytes(totalBytes)}
              trend={`${stats?.total_files ?? docs.length} unique documents`}
              icon={<HardDrive className="w-5 h-5" />}
              accent="aqua"
            />
            <StatCard
              label="High Priority"
              value={stats?.priority_summary.important.count ?? 0}
              trend={`${stats?.priority_summary.important.percentage ?? 0}% of files`}
              icon={<FileText className="w-5 h-5" />}
              accent="high"
            />
            <StatCard
              label="Medium Priority"
              value={stats?.priority_summary.normal.count ?? 0}
              trend={`${stats?.priority_summary.normal.percentage ?? 0}% of files`}
              icon={<FileText className="w-5 h-5" />}
              accent="medium"
            />
            <StatCard
              label="Low Priority"
              value={stats?.priority_summary.low.count ?? 0}
              trend={`${stats?.priority_summary.low.percentage ?? 0}% of files`}
              icon={<FileText className="w-5 h-5" />}
              accent="low"
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card padding="lg" className="space-y-4">
            <SectionHeader
              title="Format Breakdown"
              description="Count of files grouped by detected document format."
            />
            {formatEntries.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No uploaded documents found yet.</p>
            ) : (
              <div className="space-y-3">
                {formatEntries.map(([fmt, count]) => {
                  const total = Math.max(stats?.total_files ?? docs.length, 1);
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={fmt} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[var(--text)]">{fmt || 'OTHER'}</span>
                        <span className="text-[var(--text-muted)]">
                          {count} files ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card padding="lg" className="space-y-4">
            <SectionHeader
              title="Largest Documents"
              description="Top workspace files consuming storage."
              action={
                <Link to={ROUTES.DUPLICATES}>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<CopyCheck className="w-4 h-4" />}
                  >
                    Find Duplicates
                  </Button>
                </Link>
              }
            />
            {largestDocs.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">Upload files to see size insights.</p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {largestDocs.map((doc) => (
                  <Link
                    key={doc.id}
                    to={`/files/${doc.id}`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-[var(--surface-subtle)] rounded-xl px-2 -mx-2 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileFormatBadge format={doc.format} compact />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text)] truncate">
                          {doc.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {doc.file_size || doc.size || '—'}
                        </p>
                      </div>
                    </div>
                    <PriorityBadge priority={doc.priority} />
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
