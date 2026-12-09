import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookmarkMinus, Eye, RefreshCw, Search, Share2 } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Button,
  Card,
  DataTable,
  FileFormatBadge,
  PriorityBadge,
  Tabs,
  TextInput,
  type TabOption,
  type TableColumn,
} from '../../components/ui';
import { ShareDocumentModal } from '../../components/documents/ShareDocumentModal';
import { documentService } from '../../services/documentService';
import { useToast } from '../../store/ToastContext';
import type { DocumentDto, PriorityKey } from '../../types';

type SavedFilter = 'ALL' | 'BOOKMARKED' | PriorityKey;

function priorityRank(p?: PriorityKey | null): number {
  if (p === 'IMPORTANT') return 1;
  if (p === 'NORMAL') return 2;
  if (p === 'LOW') return 3;
  return 4;
}

export function SavedPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [filterTab, setFilterTab] = useState<SavedFilter>('ALL');
  const [search, setSearch] = useState('');
  const [docs, setDocs] = useState<DocumentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareTarget, setShareTarget] = useState<DocumentDto | null>(null);

  const loadSaved = useCallback(async () => {
    setLoading(true);
    try {
      const apiPriority = filterTab === 'BOOKMARKED' ? 'ALL' : filterTab;
      const list = await documentService.getSavedDocuments(
        search.trim() || undefined,
        apiPriority
      );
      setDocs(list);
    } catch (err) {
      showToast({
        title: 'Failed to load saved files',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [search, filterTab, showToast]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadSaved(), 160);
    return () => window.clearTimeout(t);
  }, [loadSaved]);

  const visibleDocs = useMemo(() => {
    if (filterTab === 'BOOKMARKED') {
      return docs.filter((d) => d.is_bookmarked);
    }
    return docs;
  }, [docs, filterTab]);

  const handleUnsave = async (doc: DocumentDto) => {
    try {
      await documentService.toggleBookmark(doc.id, false, false);
      showToast({ title: `Removed "${doc.title}" from saved`, variant: 'info' });
      void loadSaved();
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    }
  };

  const tabs: TabOption<SavedFilter>[] = [
    { id: 'ALL', label: 'All' },
    { id: 'BOOKMARKED', label: 'Bookmarked' },
    { id: 'IMPORTANT', label: 'High' },
    { id: 'NORMAL', label: 'Medium' },
    { id: 'LOW', label: 'Low' },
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
            <p className="font-semibold text-[var(--text)] truncate">{row.title}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {row.category || 'General'} • {row.size || row.file_size || '—'}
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
      header: 'Updated',
      render: (row) => (
        <span className="text-xs text-[var(--text-muted)]">{row.dateText || 'Recently'}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<Eye className="w-4 h-4" />}
            onClick={() => navigate(`/viewer/${row.id}`)}
          >
            View
          </Button>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<Share2 className="w-4 h-4" />}
            onClick={() => setShareTarget(row)}
          >
            Share
          </Button>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<BookmarkMinus className="w-4 h-4" />}
            onClick={() => void handleUnsave(row)}
          >
            Unsave
          </Button>
        </div>
      ),
    },
  ];

  return (
    <MainLayout
      pageTitle="Saved Documents"
      pageSubtitle="Bookmarked and prioritized files synced from IntelliFile"
    >
      <div className="space-y-5">
        <Card padding="md" className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <Tabs options={tabs} value={filterTab} onChange={setFilterTab} />
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-full sm:w-64">
              <TextInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved documents..."
                leftIcon={<Search className="w-4 h-4" />}
                className="h-9"
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadSaved()}
              leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </div>
        </Card>

        <DataTable
          data={visibleDocs}
          columns={columns}
          getRowKey={(row) => row.id}
          loading={loading}
          onRowClick={(row) => navigate(`/files/${row.id}`)}
          emptyTitle="No saved documents yet"
          emptyDescription="Bookmark or assign a priority to any document to find it quickly here."
        />
      </div>

      {shareTarget && (
        <ShareDocumentModal
          open={Boolean(shareTarget)}
          onClose={() => setShareTarget(null)}
          documentId={shareTarget.id}
          documentTitle={shareTarget.title}
        />
      )}
    </MainLayout>
  );
}
