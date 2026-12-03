import { useMemo, useState } from 'react';
import {
  Bell,
  CopyCheck,
  FileText,
  FolderKanban,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FileFormatBadge,
  Modal,
  PasswordInput,
  PriorityBadge,
  SectionHeader,
  Select,
  StatCard,
  StatRowSkeleton,
  Tabs,
  TextArea,
  TextInput,
  type TabOption,
  type TableColumn,
} from '../components/ui';
import { useThemeStore } from '../store/ThemeContext';
import { useToast } from '../store/ToastContext';
import type { PriorityKey } from '../types';

interface SampleComponentRow {
  id: number;
  title: string;
  format: string;
  category: string;
  size: string;
  priority: PriorityKey | null;
}

const SAMPLE_ROWS: SampleComponentRow[] = [
  {
    id: 1,
    title: 'Annual_Compliance_Review.pdf',
    format: 'PDF',
    category: 'Finance',
    size: '2.4 MB',
    priority: 'IMPORTANT',
  },
  {
    id: 2,
    title: 'Q4_Architecture_Notes.docx',
    format: 'DOCX',
    category: 'Engineering',
    size: '890 KB',
    priority: 'NORMAL',
  },
  {
    id: 3,
    title: 'Product_Showcase_Deck.pptx',
    format: 'PPTX',
    category: 'Design',
    size: '4.1 MB',
    priority: 'LOW',
  },
  {
    id: 4,
    title: 'Asset_Inventory_Draft.xlsx',
    format: 'XLSX',
    category: 'Operations',
    size: '540 KB',
    priority: null,
  },
];

type FilterTab = 'ALL' | 'IMPORTANT' | 'NORMAL' | 'LOW';

/**
 * Interactive UI Pattern & Design System reference showcasing every IntelliFile reusable component.
 */
export function DesignSystemPage() {
  const { theme, toggleTheme } = useThemeStore();
  const { showToast } = useToast();

  const [priorityTab, setPriorityTab] = useState<FilterTab>('ALL');
  const [tableLoading, setTableLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sampleName, setSampleName] = useState('');
  const [samplePriority, setSamplePriority] = useState('IMPORTANT');
  const [sampleNotes, setSampleNotes] = useState('');

  const filteredRows = useMemo(() => {
    if (priorityTab === 'ALL') return SAMPLE_ROWS;
    return SAMPLE_ROWS.filter((row) => row.priority === priorityTab);
  }, [priorityTab]);

  const tabOptions: TabOption<FilterTab>[] = [
    { id: 'ALL', label: 'All Files', count: SAMPLE_ROWS.length },
    { id: 'IMPORTANT', label: 'High', count: 1 },
    { id: 'NORMAL', label: 'Medium', count: 1 },
    { id: 'LOW', label: 'Low', count: 1 },
  ];

  const columns: TableColumn<SampleComponentRow>[] = [
    {
      key: 'title',
      header: 'Document',
      sortValue: (row) => row.title,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-0">
          <FileFormatBadge format={row.format} compact />
          <div className="min-w-0">
            <p className="font-semibold text-[var(--text)] truncate">{row.title}</p>
            <p className="text-xs text-[var(--text-muted)]">{row.category}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      sortValue: (row) => row.priority ?? 'ZZZ',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'size',
      header: 'Size',
      align: 'right',
      sortValue: (row) => row.size,
      render: (row) => <span className="text-xs font-medium text-[var(--text-muted)]">{row.size}</span>,
    },
  ];

  return (
    <MainLayout
      pageTitle="Design System & UI Kit"
      pageSubtitle="IntelliFile Dusky Aqua tokens, typography scale, and reusable desktop/mobile components"
    >
      <div className="space-y-8">
        {/* Theme & Palette Strip */}
        <Card padding="lg">
          <SectionHeader
            title="1. Brand Palette & Semantic Tokens"
            description="Adapted directly from IntelliFile Android Color.kt (Light #EFF8F8 / Dark #112A2C, Primary #55A9AF) with High/Medium/Low priority semantics."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={toggleTheme}
                leftIcon={theme === 'DARK' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              >
                Switch to {theme === 'DARK' ? 'Light' : 'Dark'}
              </Button>
            }
          />
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { name: 'Primary Aqua', hex: '#55A9AF', style: { backgroundColor: 'var(--primary)' } },
              { name: 'Deep Aqua', hex: '#358389', style: { backgroundColor: 'var(--primary-dark)' } },
              { name: 'Aqua Container', hex: '#D5ECEE', style: { backgroundColor: 'var(--container)' } },
              { name: 'Surface', hex: 'Surface Card', style: { backgroundColor: 'var(--surface)' } },
              { name: 'Background', hex: 'Canvas', style: { backgroundColor: 'var(--bg)' } },
              { name: 'Accent Mint', hex: '#26E07F', style: { backgroundColor: 'var(--accent-mint)' } },
            ].map((swatch) => (
              <div
                key={swatch.name}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5 space-y-2"
              >
                <div
                  className="h-10 rounded-lg border border-[var(--border)]"
                  style={swatch.style}
                />
                <div>
                  <p className="text-xs font-semibold text-[var(--text)]">{swatch.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{swatch.hex}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-5 border-t border-[var(--border)] flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[var(--text-muted)] mr-1">
              Priority & Format Badges:
            </span>
            <PriorityBadge priority="IMPORTANT" />
            <PriorityBadge priority="NORMAL" />
            <PriorityBadge priority="LOW" />
            <PriorityBadge priority={null} />
            <Badge variant="aqua">Aqua Status</Badge>
            <Badge variant="success">Synced</Badge>
            <Badge variant="warning">Review</Badge>
            <Badge variant="danger">Duplicate</Badge>
            <FileFormatBadge format="PDF" />
            <FileFormatBadge format="DOCX" />
            <FileFormatBadge format="PPTX" />
          </div>
        </Card>

        {/* Stat Cards */}
        <section className="space-y-4">
          <SectionHeader
            title="2. Dashboard Stat Cards"
            description="Responsive 1 → 2 → 4 column grid adapting Android's category tiles for desktop."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Documents"
              value="UI Ready"
              trend="Workspace grid tile"
              icon={<FolderKanban className="w-5 h-5" />}
              accent="aqua"
            />
            <StatCard
              label="High Priority"
              value="High"
              trend="Maps IMPORTANT"
              icon={<FileText className="w-5 h-5" />}
              accent="high"
            />
            <StatCard
              label="Medium Priority"
              value="Medium"
              trend="Maps NORMAL"
              icon={<Bell className="w-5 h-5" />}
              accent="medium"
            />
            <StatCard
              label="Low Priority"
              value="Low"
              trend="Maps LOW"
              icon={<CopyCheck className="w-5 h-5" />}
              accent="low"
            />
          </div>
        </section>

        {/* Buttons, Dialogs & Toasts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card padding="lg" className="space-y-5">
            <SectionHeader
              title="3. Buttons & Feedback Triggers"
              description="Five semantic variants across sm/md/lg heights plus toast & dialog actions."
            />
            <div className="flex flex-wrap gap-2.5">
              <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
                Primary Action
              </Button>
              <Button variant="secondary" leftIcon={<Sparkles className="w-4 h-4" />}>
                Secondary
              </Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger" leftIcon={<Trash2 className="w-4 h-4" />}>
                Delete
              </Button>
              <Button variant="primary" loading>
                Scanning...
              </Button>
            </div>

            <div className="pt-4 border-t border-[var(--border)] space-y-2.5">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Interactive Dialogs & Toast Notifications
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => setModalOpen(true)}>
                  Open Modal Dialog
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)}>
                  Open Confirm Dialog
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    showToast({
                      title: 'Document saved',
                      description: 'Synced priority update cleanly.',
                      variant: 'success',
                    })
                  }
                >
                  Success Toast
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    showToast({
                      title: 'Duplicate scan complete',
                      description: 'Detected matching hash groups.',
                      variant: 'warning',
                    })
                  }
                >
                  Warning Toast
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    showToast({
                      title: 'Upload failed',
                      description: 'Check file size or connection.',
                      variant: 'danger',
                    })
                  }
                >
                  Error Toast
                </Button>
              </div>
            </div>
          </Card>

          {/* Form Inputs */}
          <Card padding="lg" className="space-y-4">
            <SectionHeader
              title="4. Form Inputs & Select Controls"
              description="Consistent 40px controls with leading icons, password visibility toggle, and validation."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <TextInput
                label="Document Title"
                placeholder="Search or enter name..."
                value={sampleName}
                onChange={(e) => setSampleName(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
              />
              <Select
                label="Priority Level"
                value={samplePriority}
                onChange={(e) => setSamplePriority(e.target.value)}
                options={[
                  { value: 'IMPORTANT', label: 'High Priority' },
                  { value: 'NORMAL', label: 'Medium Priority' },
                  { value: 'LOW', label: 'Low Priority' },
                ]}
              />
            </div>
            <PasswordInput
              label="Security PIN / Password"
              defaultValue="123456"
              helperText="Click the eye icon to toggle visibility."
            />
            <TextArea
              label="Feedback / Support Note"
              rows={2}
              placeholder="Write optional notes or AI prompt instructions..."
              value={sampleNotes}
              onChange={(e) => setSampleNotes(e.target.value)}
            />
          </Card>
        </div>

        {/* Sortable Table & Skeletons */}
        <Card padding="lg" className="space-y-4">
          <SectionHeader
            title="5. Sortable Table, Filter Tabs & Loading Skeletons"
            description="Sample showcase table demonstrating High/Medium/Low tabs, column sorting, and skeleton state."
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Tabs options={tabOptions} value={priorityTab} onChange={setPriorityTab} />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setTableLoading((prev) => !prev)}
                >
                  {tableLoading ? 'Show Table' : 'Preview Skeleton'}
                </Button>
              </div>
            }
          />
          <DataTable
            data={filteredRows}
            columns={columns}
            getRowKey={(row) => row.id}
            loading={tableLoading}
            onRowClick={(row) =>
              showToast({
                title: row.title,
                description: `Showcase row clicked (${row.category}).`,
                variant: 'info',
              })
            }
          />
        </Card>

        {/* Loading Skeletons & Empty State Grid */}
        <section className="space-y-4">
          <SectionHeader
            title="6. Loading Skeletons & Empty States"
            description="Graceful shimmer placeholders for dashboard KPIs, cards, and empty folder states."
          />
          <StatRowSkeleton count={4} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CardSkeleton />
            <EmptyState
              title="No documents match your filter"
              description="Upload a document or switch priority tabs to populate your IntelliFile library."
              action={
                <Button size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                  Upload File
                </Button>
              }
            />
          </div>
        </section>
      </div>

      {/* Modal & Confirm Dialog Previews */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Rename Document"
        description="Example modal dialog for IntelliFile quick actions."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setModalOpen(false);
                showToast({ title: 'Changes saved', variant: 'success' });
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <TextInput
          label="New Document Title"
          defaultValue="Annual_Compliance_Review.pdf"
          helperText="File extension is preserved automatically."
        />
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          showToast({
            title: 'Confirmed destructive prompt',
            description: 'Preview confirmation handled safely.',
            variant: 'info',
          });
        }}
        title="Delete Duplicate Group?"
        message="This will permanently remove the selected duplicate copies while keeping the original file intact."
        confirmLabel="Delete Copies"
        danger
      />
    </MainLayout>
  );
}
