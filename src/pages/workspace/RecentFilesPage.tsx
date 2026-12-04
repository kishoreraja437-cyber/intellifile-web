import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Button,
  Card,
  DataTable,
  FileFormatBadge,
  PriorityBadge,
  Select,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import { documentService } from '../../services/documentService';
import { useToast } from '../../store/ToastContext';
import type { DocumentDto } from '../../types';

export function RecentFilesPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [format, setFormat] = useState('ALL');
  const [docs, setDocs] = useState<DocumentDto[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRecent = useCallback(async () => {
    setLoading(true);
    try {
      const list = await documentService.getRecentDocuments(
        30,
        search.trim() || undefined,
        format
      );
      setDocs(list);
    } catch (err) {
      showToast({
        title: 'Unable to fetch recent files',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [search, format, showToast]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadRecent(), 160);
    return () => window.clearTimeout(t);
  }, [loadRecent]);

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
              {row.size || row.file_size || '—'} • {row.total_pages || 1} pages
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'dateText',
      header: 'Last Accessed',
      render: (row) => (
        <span className="text-xs font-medium text-[var(--text-muted)]">
          {row.dateText || 'Recently'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Preview',
      align: 'right',
      render: (row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<Eye className="w-4 h-4" />}
            onClick={() => navigate(`/viewer/${row.id}`)}
          >
            Open
          </Button>
        </div>
      ),
    },
  ];

  return (
    <MainLayout
      pageTitle="Recent Files"
      pageSubtitle="Ordered history of your most recently opened and uploaded documents"
    >
      <div className="space-y-5">
        <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:w-72">
            <TextInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recent files..."
              leftIcon={<Search className="w-4 h-4" />}
              className="h-9"
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Formats' },
                { value: 'PDF', label: 'PDF' },
                { value: 'DOC', label: 'Word (DOC/DOCX)' },
                { value: 'PPT', label: 'PPT (PPT/PPTX)' },
                { value: 'OTHER', label: 'Other Formats' },
              ]}
            />
          </div>
        </Card>

        <DataTable
          data={docs}
          columns={columns}
          getRowKey={(row) => row.id}
          loading={loading}
          onRowClick={(row) => navigate(`/files/${row.id}`)}
          emptyTitle="No recent activity"
          emptyDescription="Documents appear here as you upload or open them."
        />
      </div>
    </MainLayout>
  );
}
