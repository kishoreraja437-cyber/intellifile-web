import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  CopyCheck,
  Eye,
  FileArchive,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FileFormatBadge,
  PriorityBadge,
  Select,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import { ShareDocumentModal } from '../../components/documents/ShareDocumentModal';
import { UploadDocumentModal } from '../../components/documents/UploadDocumentModal';
import { documentService } from '../../services/documentService';
import { useToast } from '../../store/ToastContext';
import type { DocumentDto, PriorityKey } from '../../types';
import { ROUTES } from '../../utilities/navigation';

type PriorityFilter = 'ALL' | PriorityKey;
type FormatFilter = 'ALL' | 'PDF' | 'DOC' | 'PPT' | 'OTHER';
type SortOption = 'recent' | 'title' | 'size' | 'priority';

function priorityRank(p?: PriorityKey | null): number {
  if (p === 'IMPORTANT') return 1;
  if (p === 'NORMAL') return 2;
  if (p === 'LOW') return 3;
  return 4;
}

export function MyFilesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const rawPriority = (searchParams.get('priority')?.toUpperCase() || 'ALL') as PriorityFilter;
  const priority: PriorityFilter = ['ALL', 'IMPORTANT', 'NORMAL', 'LOW'].includes(rawPriority)
    ? rawPriority
    : 'ALL';
  const search = searchParams.get('search') || '';

  const [format, setFormat] = useState<FormatFilter>('ALL');
  const [category, setCategory] = useState<string>('ALL');
  const [sort, setSort] = useState<SortOption>('priority');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const updateQueryParams = (nextPriority: PriorityFilter, nextSearch: string) => {
    const nextParams = new URLSearchParams();
    if (nextPriority !== 'ALL') nextParams.set('priority', nextPriority);
    if (nextSearch.trim()) nextParams.set('search', nextSearch);
    setSearchParams(nextParams, { replace: true });
  };

  const setPriority = (nextPriority: PriorityFilter) => updateQueryParams(nextPriority, search);
  const setSearch = (nextSearch: string) => updateQueryParams(priority, nextSearch);

  const [documents, setDocuments] = useState<DocumentDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [shareDoc, setShareDoc] = useState<DocumentDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const list = await documentService.listDocuments({
        search: search.trim() || undefined,
        priority,
        format,
        category: category === 'ALL' ? undefined : category,
        sort: sort === 'priority' ? 'recent' : sort,
      });
      const ordered =
        sort === 'priority'
          ? [...list].sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority))
          : list;
      setDocuments(ordered);
    } catch (err) {
      showToast({
        title: 'Unable to fetch documents',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [search, priority, format, category, sort, showToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchDocuments();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchDocuments]);

  const handleToggleBookmark = async (doc: DocumentDto) => {
    try {
      const res = await documentService.toggleBookmark(doc.id, !doc.is_bookmarked, !doc.is_bookmarked);
      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? { ...item, is_bookmarked: res.is_bookmarked, is_saved: res.is_saved }
            : item
        )
      );
      showToast({
        title: res.is_bookmarked ? 'Added to Saved' : 'Removed from Saved',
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

  const handlePriorityChange = async (doc: DocumentDto, nextPriority: PriorityKey) => {
    try {
      await documentService.setPriority(doc.id, nextPriority);
      setDocuments((prev) =>
        prev.map((item) => (item.id === doc.id ? { ...item, priority: nextPriority } : item))
      );
      showToast({ title: 'Priority updated', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Priority update failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await documentService.deleteDocument(deleteTarget.id);
      setDocuments((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast({ title: `Deleted ${deleteTarget.title}`, variant: 'info' });
      setDeleteTarget(null);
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

  const priorityOptions: {
    id: Exclude<PriorityFilter, 'ALL'>;
    label: string;
    activeClass: string;
  }[] = [
    {
      id: 'IMPORTANT',
      label: 'High Priority',
      activeClass:
        'bg-rose-500/15 text-rose-500 border-rose-500/40 shadow-[var(--shadow-xs)]',
    },
    {
      id: 'NORMAL',
      label: 'Medium Priority',
      activeClass:
        'bg-amber-500/15 text-amber-500 border-amber-500/40 shadow-[var(--shadow-xs)]',
    },
    {
      id: 'LOW',
      label: 'Low Priority',
      activeClass:
        'bg-emerald-500/15 text-emerald-500 border-emerald-500/40 shadow-[var(--shadow-xs)]',
    },
  ];

  const columns: TableColumn<DocumentDto>[] = [
    {
      key: 'title',
      header: 'Document',
      sortValue: (row) => row.title,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-0">
          <FileFormatBadge format={row.format} compact />
          <div className="min-w-0">
            <p className="font-semibold text-[var(--text)] truncate max-w-[260px] sm:max-w-xs">
              {row.title}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {row.category || 'General'} • {row.file_size || row.size || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      sortValue: (row) => priorityRank(row.priority),
      render: (row) => (
        <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-2">
          <PriorityBadge priority={row.priority} />
          <select
            aria-label={`Change priority for ${row.title}`}
            value={row.priority ?? ''}
            onChange={(e) => {
              const val = e.target.value as PriorityKey;
              if (val) void handlePriorityChange(row, val);
            }}
            className="h-7 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 text-[11px] font-medium text-[var(--text-muted)] hover:border-[var(--primary)] cursor-pointer"
          >
            <option value="" disabled>
              Set...
            </option>
            <option value="IMPORTANT">High</option>
            <option value="NORMAL">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Accessed',
      render: (row) => (
        <span className="text-xs text-[var(--text-muted)]">{row.dateText || 'Recently'}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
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
            title={row.is_bookmarked ? 'Remove bookmark' : 'Save bookmark'}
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
            onClick={() => setShareDoc(row)}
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
      pageTitle="My Files"
      pageSubtitle="Organize documents by High, Medium, and Low priority, manage bookmarks, and launch storage tools"
    >
      <div className="space-y-6">
        {/* Top White-Theme Dusky Aqua Utility Cards (Duplicate Detective + ZIP Extractor) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[#55A9AF]/65 bg-[var(--surface)] p-5 shadow-[0_6px_22px_rgba(85,169,175,0.12)] hover:border-[var(--primary)] transition-all duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[var(--container)]/75 border border-[var(--border-strong)] text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                <CopyCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[var(--text)]">Duplicate File Detective</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Find and manage duplicate files to save storage space across your library or local folders.
                </p>
              </div>
            </div>
            <Link to={ROUTES.DUPLICATES} className="shrink-0">
              <Button size="sm" leftIcon={<Search className="w-3.5 h-3.5" />}>
                Scan Now
              </Button>
            </Link>
          </div>

          <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[var(--container)]/75 border border-[var(--border)] text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                <FileArchive className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[var(--text)]">ZIP Extractor</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Inspect archive directories, preview text entries, and extract files locally in your browser.
                </p>
              </div>
            </div>
            <Link to={ROUTES.EXTRACTOR} className="shrink-0">
              <Button variant="secondary" size="sm">
                Open Extractor
              </Button>
            </Link>
          </Card>
        </div>

        {/* Filter & Action Toolbar */}
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="space-y-2 w-full xl:w-auto xl:min-w-[420px]">
              <div>
                <button
                  type="button"
                  onClick={() => setPriority('ALL')}
                  aria-pressed={priority === 'ALL'}
                  className={`inline-flex items-center justify-center rounded-xl border px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer ${
                    priority === 'ALL'
                      ? 'bg-[var(--surface)] text-[var(--primary-dark)] border-[var(--primary)] shadow-[var(--shadow-xs)]'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
                  }`}
                >
                  All Files
                </button>
              </div>
              <div
                role="tablist"
                aria-label="Priority Filter"
                className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1"
              >
                {priorityOptions.map((opt) => {
                  const active = priority === opt.id;
                  return (
                    <button
                      key={opt.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setPriority(opt.id)}
                      className={`w-full inline-flex items-center justify-center whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer ${
                        active
                          ? opt.activeClass
                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
              <div className="w-full sm:w-56">
                <TextInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by title or content..."
                  leftIcon={<Search className="w-4 h-4" />}
                  className="h-9"
                />
              </div>

              <div className="grid grid-cols-3 sm:flex items-center gap-2">
                <div className="sm:w-28">
                  <Select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as FormatFilter)}
                    options={[
                      { value: 'ALL', label: 'All Types' },
                      { value: 'PDF', label: 'PDF' },
                      { value: 'DOC', label: 'DOC / DOCX' },
                      { value: 'PPT', label: 'PPT / PPTX' },
                      { value: 'OTHER', label: 'Other' },
                    ]}
                  />
                </div>

                <div className="sm:w-32">
                  <Select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    options={[
                      { value: 'ALL', label: 'All Categories' },
                      { value: 'General', label: 'General' },
                      { value: 'Assignment', label: 'Assignment' },
                      { value: 'Notes', label: 'Notes' },
                      { value: 'Project Report', label: 'Project Report' },
                      { value: 'Research Paper', label: 'Research Paper' },
                      { value: 'Finance', label: 'Finance' },
                      { value: 'Resume', label: 'Resume' },
                    ]}
                  />
                </div>

                <div className="sm:w-28">
                  <Select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortOption)}
                    options={[
                      { value: 'priority', label: 'Priority (High → Low)' },
                      { value: 'recent', label: 'Recent' },
                      { value: 'title', label: 'Title A–Z' },
                      { value: 'size', label: 'Size' },
                    ]}
                  />
                </div>
              </div>

              <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Table view"
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-[var(--surface)] text-[var(--primary-dark)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[var(--surface)] text-[var(--primary-dark)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => void fetchDocuments()}
                leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </Button>
              <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setUploadOpen(true)}>
                Upload
              </Button>
            </div>
          </div>
        </Card>

        {/* Results */}
        {viewMode === 'table' ? (
          <DataTable
            data={documents}
            columns={columns}
            getRowKey={(row) => row.id}
            loading={loading}
            onRowClick={(row) => navigate(`/files/${row.id}`)}
            emptyTitle="No matching documents found"
            emptyDescription="Try clearing filters or upload a new document into your library."
          />
        ) : loading ? (
          <DataTable
            data={[]}
            columns={columns}
            getRowKey={(row) => row.id}
            loading
          />
        ) : documents.length === 0 ? (
          <EmptyState
            title="No matching documents found"
            description="Upload a file or reset your active filters."
            action={
              <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setUploadOpen(true)}>
                Upload File
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <Card
                key={doc.id}
                padding="md"
                interactive
                onClick={() => navigate(`/files/${doc.id}`)}
                className="flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <FileFormatBadge format={doc.format} compact />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text)] truncate">{doc.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {doc.category || 'General'} • {doc.file_size || doc.size || '—'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleToggleBookmark(doc);
                    }}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      doc.is_bookmarked
                        ? 'text-[var(--primary-dark)] bg-[var(--container)]/60'
                        : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                  <PriorityBadge priority={doc.priority} />
                  <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => navigate(`/viewer/${doc.id}`)}>
                      View
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setShareDoc(doc)}>
                      Share
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <UploadDocumentModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => {
          void fetchDocuments();
        }}
      />

      {shareDoc && (
        <ShareDocumentModal
          open={Boolean(shareDoc)}
          onClose={() => setShareDoc(null)}
          documentId={shareDoc.id}
          documentTitle={shareDoc.title}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Document?"
        message={`This will permanently delete "${deleteTarget?.title ?? ''}" from your IntelliFile library and AI search index.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </MainLayout>
  );
}
