import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bookmark,
  CalendarClock,
  CopyCheck,
  Eye,
  FileArchive,
  FolderKanban,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FileFormatBadge,
  PriorityBadge,
  SectionHeader,
  StatCard,
  StatRowSkeleton,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import { ShareDocumentModal } from '../../components/documents/ShareDocumentModal';
import { UploadDocumentModal } from '../../components/documents/UploadDocumentModal';
import { aiService } from '../../services/aiService';
import { documentService } from '../../services/documentService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type {
  AiConversationDto,
  DocumentDto,
  DocumentStatisticsDto,
  ReminderItemDto,
} from '../../types';
import { ROUTES } from '../../utilities/navigation';

interface PriorityDonutProps {
  total: number;
  high: number;
  medium: number;
  low: number;
}

function PriorityDonutChart({ high, medium, low }: PriorityDonutProps) {
  const markedTotal = high + medium + low;
  const safeTotal = Math.max(markedTotal, 1);

  const segments = [
    { label: 'High', value: high, color: '#E11D48' },
    { label: 'Medium', value: medium, color: '#D97706' },
    { label: 'Low', value: low, color: '#059669' },
  ];

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const [sweepProgress, setSweepProgress] = useState(0);

  useEffect(() => {
    if (markedTotal <= 0) {
      setSweepProgress(0);
      return;
    }
    setSweepProgress(0);
    let frameId = 0;
    const duration = 1100;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Cubic ease-out matching Android FastOutSlowIn feel
      const eased = 1 - Math.pow(1 - t, 3);
      setSweepProgress(eased);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [markedTotal, high, medium, low]);

  const renderedSegments = (() => {
    let offsetAcc = 0;
    return segments
      .filter((seg) => seg.value > 0)
      .map((seg) => {
        const fullDash = (seg.value / safeTotal) * circumference;
        const animatedDash = fullDash * sweepProgress;
        const dashOffset = -(offsetAcc * sweepProgress);
        offsetAcc += fullDash;
        return { ...seg, animatedDash, dashOffset };
      });
  })();

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90 overflow-visible" aria-label="Priority distribution chart">
          <defs>
            <filter id="priority-donut-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
            </filter>
          </defs>
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth="12"
          />
          {/* 1. Neon Radiant Bloom Layer (pulsing like Android infiniteTransition) */}
          {markedTotal > 0 && (
            <g className="animate-pulse">
              {renderedSegments.map((seg) => (
                <circle
                  key={`${seg.label}-glow`}
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeOpacity={0.35}
                  filter="url(#priority-donut-glow)"
                  strokeDasharray={`${seg.animatedDash} ${circumference * 2}`}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="butt"
                />
              ))}
            </g>
          )}
          {/* 2. Crisp Solid Segments */}
          {markedTotal > 0 &&
            renderedSegments.map((seg) => (
              <circle
                key={seg.label}
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="12"
                strokeDasharray={`${seg.animatedDash} ${circumference * 2}`}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
              />
            ))}
        </svg>
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center transition-transform duration-300"
          style={{ transform: `scale(${0.85 + 0.15 * sweepProgress})` }}
        >
          <span className="text-xl font-bold text-[var(--text)] leading-none">{markedTotal}</span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Marked
          </span>
        </div>
      </div>

      <div className="flex-1 w-full grid grid-cols-1 gap-2.5 text-xs">
        {segments.map((seg) => {
          const pct = markedTotal > 0 ? Math.round((seg.value / markedTotal) * 100) : 0;
          return (
            <div
              key={seg.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-2 flex items-center justify-between gap-1.5 min-w-0"
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text)] min-w-0 truncate">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="font-bold text-[var(--text-muted)] whitespace-nowrap shrink-0">
                {seg.value} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Standard User Web Dashboard integrating live document statistics, priority & format charts,
 * recent documents with inline actions, upcoming reminders, and recent AI conversations.
 */
function priorityRank(p?: string | null): number {
  if (p === 'IMPORTANT') return 1;
  if (p === 'NORMAL') return 2;
  if (p === 'LOW') return 3;
  return 4;
}

export function HomePage() {
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [stats, setStats] = useState<DocumentStatisticsDto | null>(null);
  const [recentFiles, setRecentFiles] = useState<DocumentDto[]>([]);
  const [recentChats, setRecentChats] = useState<AiConversationDto[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<DocumentDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const upcomingReminders = useMemo<ReminderItemDto[]>(() => {
    if (!user) return [];
    try {
      const raw = localStorage.getItem(`intellifile_reminders_${user.id}`);
      const parsed = raw ? (JSON.parse(raw) as ReminderItemDto[]) : [];
      return parsed
        .filter((r) => !r.completed)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4);
    } catch {
      return [];
    }
  }, [user]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [statRes, recentRes, historyRes] = await Promise.all([
        documentService.getStatistics(),
        documentService.getRecentDocuments(10),
        aiService.getHistory().catch(() => [] as AiConversationDto[]),
      ]);
      setStats(statRes);
      setRecentFiles(recentRes);
      setRecentChats(historyRes.slice(0, 4));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load dashboard data.';
      setErrorMessage(msg);
      showToast({
        title: 'Dashboard refresh failed',
        description: msg,
        variant: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const filteredRecent = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recentFiles;
    return recentFiles.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q) ||
        (item.category ?? '').toLowerCase().includes(q)
    );
  }, [recentFiles, searchQuery]);

  const formatEntries = useMemo(() => {
    const map = stats?.formats ?? {};
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [stats]);

  const handleToggleBookmark = async (doc: DocumentDto) => {
    try {
      const res = await documentService.toggleBookmark(doc.id, !doc.is_bookmarked, !doc.is_bookmarked);
      setRecentFiles((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? { ...item, is_bookmarked: res.is_bookmarked, is_saved: res.is_saved }
            : item
        )
      );
      showToast({
        title: res.is_bookmarked ? 'Document bookmarked' : 'Bookmark removed',
        variant: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Bookmark failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await documentService.deleteDocument(deleteTarget.id);
      showToast({ title: `Deleted "${deleteTarget.title}"`, variant: 'info' });
      setDeleteTarget(null);
      void loadDashboard();
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setDeleting(false);
    }
  };

  const totalFiles = stats?.total_files ?? 0;
  const highCount = stats?.priority_summary.important.count ?? 0;
  const mediumCount = stats?.priority_summary.normal.count ?? 0;
  const lowCount = stats?.priority_summary.low.count ?? 0;
  const highPct = stats?.priority_summary.important.percentage ?? 0;
  const mediumPct = stats?.priority_summary.normal.percentage ?? 0;
  const lowPct = stats?.priority_summary.low.percentage ?? 0;

  const recentColumns: TableColumn<DocumentDto>[] = [
    {
      key: 'title',
      header: 'Document',
      sortValue: (row) => row.title,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-0">
          <FileFormatBadge format={row.format} compact />
          <div className="min-w-0">
            <p className="font-semibold text-[var(--text)] truncate max-w-[220px] sm:max-w-xs">
              {row.title}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {row.size || row.file_size || '—'} • {row.total_pages || 1} pages
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      sortValue: (row) => priorityRank(row.priority),
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'date',
      header: 'Accessed',
      render: (row) => (
        <span className="text-xs font-medium text-[var(--text-muted)]">
          {row.dateText || 'Recently'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Quick Actions',
      align: 'right',
      render: (row) => (
        <div
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center justify-end gap-1"
        >
          <button
            type="button"
            title="Open Viewer"
            onClick={() => navigate(`/viewer/${row.id}`)}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--container)]/60 hover:text-[var(--primary-dark)] cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            title={row.is_bookmarked ? 'Remove bookmark' : 'Bookmark'}
            onClick={() => void handleToggleBookmark(row)}
            className={`p-1.5 rounded-lg cursor-pointer ${
              row.is_bookmarked
                ? 'text-[var(--primary-dark)] bg-[var(--container)]/60'
                : 'text-[var(--text-muted)] hover:bg-[var(--container)]/60'
            }`}
          >
            <Bookmark className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Share document"
            onClick={() => setShareTarget(row)}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--container)]/60 hover:text-[var(--text)] cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete document"
            onClick={() => setDeleteTarget(row)}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <MainLayout
      pageTitle={`Welcome back${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}`}
      pageSubtitle="Live workspace metrics, priority analytics, recent documents, and AI activity"
    >
      <div className="space-y-6">
        {/* Error State Banner with Retry */}
        {errorMessage && (
          <Card
            padding="md"
            className="border-[var(--danger-border)] bg-[var(--danger-bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 text-sm text-[var(--danger)] font-medium">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadDashboard()}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Retry
            </Button>
          </Card>
        )}

        {/* User Account Summary & Quick Actions Header */}
        <Card padding="lg" className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {user?.profile_image ? (
              <img
                src={user.profile_image}
                alt={user.full_name}
                className="w-12 h-12 rounded-2xl object-cover border border-[var(--border)] shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-[var(--container)] text-[var(--primary-dark)] text-lg font-bold flex items-center justify-center shrink-0">
                {user?.full_name?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[var(--text)] truncate">
                  {user?.full_name ?? 'Workspace'}
                </h2>
                <Badge variant="aqua">Standard User</Badge>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] truncate">
                {user?.email} • {totalFiles} total files • {stats?.saved_files ?? 0} saved
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadDashboard()}
              leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Link to={ROUTES.AI}>
              <Button variant="secondary" leftIcon={<Sparkles className="w-4 h-4" />}>
                Ask AI
              </Button>
            </Link>
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setUploadOpen(true)}>
              Upload Document
            </Button>
          </div>
        </Card>

        {/* Priority & Library KPI Grid */}
        {loading ? (
          <StatRowSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Documents"
              value={totalFiles}
              trend={`${stats?.saved_files ?? 0} saved or prioritized`}
              icon={<FolderKanban className="w-5 h-5" />}
              accent="aqua"
              onClick={() => navigate(ROUTES.FILES)}
            />
            <StatCard
              label="High Priority"
              value={highCount}
              trend={`${highPct}% of library`}
              icon={<img src="/assets/priority_badge_important.png" alt="High Priority" className="w-5 h-5 object-contain" />}
              accent="high"
              onClick={() => navigate(`${ROUTES.FILES}?priority=IMPORTANT`)}
            />
            <StatCard
              label="Medium Priority"
              value={mediumCount}
              trend={`${mediumPct}% of library`}
              icon={<img src="/assets/priority_badge_normal.png" alt="Medium Priority" className="w-5 h-5 object-contain" />}
              accent="medium"
              onClick={() => navigate(`${ROUTES.FILES}?priority=NORMAL`)}
            />
            <StatCard
              label="Low Priority"
              value={lowCount}
              trend={`${lowPct}% of library`}
              icon={<img src="/assets/priority_badge_low.png" alt="Low Priority" className="w-5 h-5 object-contain" />}
              accent="low"
              onClick={() => navigate(`${ROUTES.FILES}?priority=LOW`)}
            />
          </div>
        )}

        {/* Analytics Charts Row */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card padding="lg" className="space-y-4">
              <SectionHeader
                title="Priority Distribution"
                description="Real-time breakdown across High, Medium, and Low priority files."
                action={
                  <Link to={ROUTES.FILES}>
                    <Button variant="ghost" size="sm">
                      Filter Library
                    </Button>
                  </Link>
                }
              />
              <PriorityDonutChart
                total={totalFiles}
                high={highCount}
                medium={mediumCount}
                low={lowCount}
              />
            </Card>

            <Card padding="lg" className="space-y-4">
              <SectionHeader
                title="Document Formats"
                description="Distribution by uploaded file type from /documents/statistics.php."
                action={
                  <Link to={ROUTES.SETTINGS_STORAGE}>
                    <Button variant="ghost" size="sm">
                      Storage Details
                    </Button>
                  </Link>
                }
              />
              {formatEntries.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-4">
                  Upload your first document to view format analytics.
                </p>
              ) : (
                <div className="space-y-3">
                  {formatEntries.slice(0, 4).map(([fmt, count]) => {
                    const pct = totalFiles > 0 ? Math.round((count / totalFiles) * 100) : 0;
                    return (
                      <div key={fmt} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-[var(--text)]">{fmt || 'OTHER'}</span>
                          <span className="text-[var(--text-muted)]">
                            {count} files ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Recent Documents + Right Insights / Tools Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            <SectionHeader
              title="Recent Files"
              description="Filter your recent uploads or run quick View, Bookmark, Share, and Delete actions."
              action={
                <div className="flex items-center gap-2">
                  <div className="w-44 sm:w-56">
                    <TextInput
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter recent..."
                      leftIcon={<Search className="w-3.5 h-3.5" />}
                      className="h-8 text-xs"
                    />
                  </div>
                  <Link to={ROUTES.RECENT}>
                    <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                      View All
                    </Button>
                  </Link>
                </div>
              }
            />
            <DataTable
              data={filteredRecent}
              columns={recentColumns}
              getRowKey={(row) => row.id}
              loading={loading}
              onRowClick={(row) => navigate(`/files/${row.id}`)}
              emptyTitle={searchQuery ? 'No matching recent files' : 'No recent files yet'}
              emptyDescription={
                searchQuery
                  ? 'Try clearing your dashboard search filter.'
                  : 'Upload your first PDF, Word, or PowerPoint file to get started.'
              }
            />
          </div>

          {/* Side Column: Upcoming Reminders, Recent AI Activity & Smart Tools */}
          <div className="lg:col-span-4 space-y-5">
            {/* Smart Reminders Widget */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--text)] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[var(--primary)]" />
                  Upcoming Reminders
                </span>
                <Link to={ROUTES.REMINDERS} className="text-xs font-semibold text-[var(--primary-dark)] hover:underline">
                  Manage
                </Link>
              </div>
              {upcomingReminders.length === 0 ? (
                <EmptyState
                  title="No pending deadlines"
                  description="Add reminders or scan documents in Smart Reminders."
                  icon={<CalendarClock className="w-5 h-5" />}
                  action={
                    <Link to={ROUTES.REMINDERS}>
                      <Button size="sm" variant="secondary">
                        Open Reminders
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {upcomingReminders.map((rem) => (
                    <div key={rem.id} className="py-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text)] truncate">
                          {rem.title}
                        </span>
                        <PriorityBadge priority={rem.priority} />
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Due {new Date(rem.dueDate).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent AI Activity Widget */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--text)] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[var(--primary)]" />
                  Recent AI Chats
                </span>
                <Link to={ROUTES.AI_HISTORY} className="text-xs font-semibold text-[var(--primary-dark)] hover:underline">
                  History
                </Link>
              </div>
              {recentChats.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">
                  No AI conversations yet. Ask IntelliFile to analyze or summarize a document.
                </p>
              ) : (
                <div className="space-y-2">
                  {recentChats.map((chat) => (
                    <Link
                      key={chat.id}
                      to={`${ROUTES.AI}?conversation=${chat.id}`}
                      className="block rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5 hover:border-[var(--primary)] transition-colors"
                    >
                      <p className="text-xs font-semibold text-[var(--text)] truncate">
                        {chat.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] truncate">
                        {chat.dateText} • {chat.category}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            {/* Quick Smart Tools */}
            <div className="grid grid-cols-2 gap-3">
              <Link to={ROUTES.DUPLICATES}>
                <Card padding="sm" interactive className="text-center space-y-1.5 h-full">
                  <CopyCheck className="w-5 h-5 mx-auto text-[var(--primary-dark)]" />
                  <p className="text-xs font-bold text-[var(--text)]">Duplicate Scan</p>
                </Card>
              </Link>
              <Link to={ROUTES.EXTRACTOR}>
                <Card padding="sm" interactive className="text-center space-y-1.5 h-full">
                  <FileArchive className="w-5 h-5 mx-auto text-[var(--primary-dark)]" />
                  <p className="text-xs font-bold text-[var(--text)]">ZIP Extractor</p>
                </Card>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <UploadDocumentModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => {
          void loadDashboard();
        }}
      />

      {shareTarget && (
        <ShareDocumentModal
          open={Boolean(shareTarget)}
          onClose={() => setShareTarget(null)}
          documentId={shareTarget.id}
          documentTitle={shareTarget.title}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Document?"
        message={`Permanently delete "${deleteTarget?.title ?? ''}" from IntelliFile?`}
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </MainLayout>
  );
}
