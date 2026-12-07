import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CopyCheck, FolderOpen, HardDrive } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  FileFormatBadge,
  PriorityBadge,
  SectionHeader,
  StatCard,
  StatRowSkeleton,
  Tabs,
} from '../../components/ui';
import { documentService } from '../../services/documentService';
import type { DocumentDto, DocumentStatisticsDto } from '../../types';
import { formatBytes, parseSizeToBytes } from '../../utilities/fileFormatting';
import { ROUTES } from '../../utilities/navigation';

type StorageTab = 'CLOUD' | 'LOCAL';

interface LocalBucket {
  label: string;
  count: number;
  bytes: number;
}

const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg']);
const VIDEO_EXT = new Set(['mp4', 'mkv', 'mov', 'avi', 'webm']);
const AUDIO_EXT = new Set(['mp3', 'wav', 'aac', 'flac', 'ogg']);
const ARCHIVE_EXT = new Set(['zip', 'rar', '7z', 'tar', 'gz']);
const DOC_EXT = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'md']);
const SHEET_EXT = new Set(['xls', 'xlsx', 'csv']);

function classifyLocalFile(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (DOC_EXT.has(ext)) return 'Documents & Slides';
  if (SHEET_EXT.has(ext)) return 'Spreadsheets';
  if (IMAGE_EXT.has(ext)) return 'Images';
  if (VIDEO_EXT.has(ext)) return 'Videos';
  if (AUDIO_EXT.has(ext)) return 'Audio';
  if (ARCHIVE_EXT.has(ext)) return 'Archives';
  return 'Other Files';
}

export function StorageAnalyticsPage() {
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [viewMode, setViewMode] = useState<StorageTab>('CLOUD');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DocumentStatisticsDto | null>(null);
  const [docs, setDocs] = useState<DocumentDto[]>([]);

  const [quotaInfo, setQuotaInfo] = useState<{ usage: number; quota: number } | null>(null);
  const [localBuckets, setLocalBuckets] = useState<LocalBucket[]>([]);
  const [localTotalCount, setLocalTotalCount] = useState(0);
  const [localTotalBytes, setLocalTotalBytes] = useState(0);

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

    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          if (active && typeof est.usage === 'number' && typeof est.quota === 'number') {
            setQuotaInfo({ usage: est.usage, quota: est.quota });
          }
        })
        .catch(() => {});
    }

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

  const handleAnalyzeLocalFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const bucketMap = new Map<string, { count: number; bytes: number }>();
    let total = 0;
    for (const file of files) {
      const cat = classifyLocalFile(file.name);
      const cur = bucketMap.get(cat) ?? { count: 0, bytes: 0 };
      cur.count += 1;
      cur.bytes += file.size;
      bucketMap.set(cat, cur);
      total += file.size;
    }

    const grouped: LocalBucket[] = Array.from(bucketMap.entries())
      .map(([label, v]) => ({ label, count: v.count, bytes: v.bytes }))
      .sort((a, b) => b.bytes - a.bytes);

    setLocalBuckets(grouped);
    setLocalTotalCount(files.length);
    setLocalTotalBytes(total);
  };

  return (
    <MainLayout
      pageTitle="Storage Analytics"
      pageSubtitle="Analyze IntelliFile library footprint or inspect local files by category"
      backTo={{ label: 'Back to Profile', to: '/profile' }}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={viewMode}
            onChange={setViewMode}
            options={[
              { id: 'CLOUD', label: 'Document Library' },
              { id: 'LOCAL', label: 'Local Folder & Quota' },
            ]}
          />
          {quotaInfo && (
            <Badge variant="aqua">
              Browser Storage Quota: {formatBytes(quotaInfo.usage)} / {formatBytes(quotaInfo.quota)}
            </Badge>
          )}
        </div>

        {viewMode === 'CLOUD' ? (
          <>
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
                  icon={<img src="/assets/priority_badge_important.png" alt="High Priority" className="w-5 h-5 object-contain" />}
                  accent="high"
                />
                <StatCard
                  label="Medium Priority"
                  value={stats?.priority_summary.normal.count ?? 0}
                  trend={`${stats?.priority_summary.normal.percentage ?? 0}% of files`}
                  icon={<img src="/assets/priority_badge_normal.png" alt="Medium Priority" className="w-5 h-5 object-contain" />}
                  accent="medium"
                />
                <StatCard
                  label="Low Priority"
                  value={stats?.priority_summary.low.count ?? 0}
                  trend={`${stats?.priority_summary.low.percentage ?? 0}% of files`}
                  icon={<img src="/assets/priority_badge_low.png" alt="Low Priority" className="w-5 h-5 object-contain" />}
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
                  <p className="text-sm text-[var(--text-muted)]">
                    Upload files to see size insights.
                  </p>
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
          </>
        ) : (
          <Card padding="lg" className="space-y-5">
            <SectionHeader
              title="Local File Category Analyzer"
              description="Select local files to categorize their footprint across documents, spreadsheets, media, and archives."
              action={
                <div>
                  <Button
                    size="sm"
                    leftIcon={<FolderOpen className="w-4 h-4" />}
                    onClick={() => folderInputRef.current?.click()}
                  >
                    Select Local Files
                  </Button>
                  <input
                    ref={folderInputRef}
                    type="file"
                    multiple
                    onChange={handleAnalyzeLocalFiles}
                    className="hidden"
                  />
                </div>
              }
            />

            {localBuckets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
                Click <strong>Select Local Files</strong> to compute real category sizes locally in your browser.
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  Analyzed {localTotalCount} files • Total {formatBytes(localTotalBytes)}
                </p>
                <div className="space-y-3">
                  {localBuckets.map((b) => {
                    const pct =
                      localTotalBytes > 0 ? Math.round((b.bytes / localTotalBytes) * 100) : 0;
                    return (
                      <div key={b.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-[var(--text)]">
                            {b.label} ({b.count} files)
                          </span>
                          <span className="text-[var(--text-muted)]">
                            {formatBytes(b.bytes)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--primary)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </MainLayout>
  );
}
