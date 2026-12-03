import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CopyCheck,
  FileSearch,
  FolderOpen,
  Search,
  Trash2,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  FileFormatBadge,
  Tabs,
  type TabOption,
} from '../../components/ui';
import { documentService } from '../../services/documentService';
import { useToast } from '../../store/ToastContext';
import type { DocumentDto } from '../../types';
import { formatBytes, parseSizeToBytes } from '../../utilities/fileFormatting';

interface DuplicateEntry {
  key: string;
  name: string;
  sizeBytes: number;
  sizeText: string;
  format: string;
  source: 'CLOUD' | 'LOCAL';
  docId?: number;
  detailText: string;
  isPrimary?: boolean;
}

interface DuplicateGroup {
  id: string;
  label: string;
  signature: string;
  format: string;
  savingsBytes: number;
  items: DuplicateEntry[];
}

type FormatTab = 'ALL' | 'PDF' | 'DOC' | 'PPT';

async function sha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function inferFormat(name: string): string {
  const ext = name.split('.').pop()?.toUpperCase() ?? 'FILE';
  return ext;
}

function stripCopySuffix(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s*\(\d+\)(?=\.[^.]+$|$)/, '')
    .replace(/[-_ ]?copy(?=\.[^.]+$|$)/, '')
    .trim();
}

export function DuplicateFilesPage() {
  const { showToast } = useToast();
  const localPickerRef = useRef<HTMLInputElement | null>(null);

  const [scanning, setScanning] = useState(false);
  const [lastScanTime, setLastScanTime] = useState<string>('Not scanned yet');
  const [groups, setGroups] = useState<DuplicateGroup[]>([]);
  const [activeTab, setActiveTab] = useState<FormatTab>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<DuplicateEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const scanCloudLibrary = async () => {
    setScanning(true);
    try {
      const docs = await documentService.listDocuments({ sort: 'recent' });
      const buckets = new Map<string, DocumentDto[]>();

      for (const doc of docs) {
        const sizeKey = doc.file_size || doc.size || '';
        const textSig = doc.content_text?.trim()
          ? doc.content_text.trim().slice(0, 120).toLowerCase()
          : '';
        const baseName = stripCopySuffix(doc.title);
        const signature = textSig
          ? `content:${textSig}:${doc.format.toUpperCase()}`
          : `name:${baseName}:${sizeKey}`;

        const arr = buckets.get(signature) ?? [];
        arr.push(doc);
        buckets.set(signature, arr);
      }

      const found: DuplicateGroup[] = [];
      for (const [sig, arr] of buckets.entries()) {
        if (arr.length < 2) continue;
        const unitBytes = parseSizeToBytes(arr[0].file_size || arr[0].size);
        found.push({
          id: sig,
          label: arr[0].title,
          signature: sig.slice(0, 24),
          format: arr[0].format.toUpperCase(),
          savingsBytes: unitBytes * (arr.length - 1),
          items: arr.map((d, idx) => ({
            key: `cloud-${d.id}`,
            name: d.title,
            sizeBytes: parseSizeToBytes(d.file_size || d.size),
            sizeText: d.file_size || d.size || '—',
            format: d.format.toUpperCase(),
            source: 'CLOUD',
            docId: d.id,
            detailText: `${d.location} • ${d.category}`,
            isPrimary: idx === 0,
          })),
        });
      }

      setGroups(found);
      setLastScanTime(new Date().toLocaleString());
      showToast({
        title: found.length > 0 ? `Found ${found.length} duplicate group(s)` : 'Library is clean',
        description:
          found.length > 0
            ? 'Review duplicate copies below.'
            : 'No duplicate entries matched across your uploaded documents.',
        variant: found.length > 0 ? 'warning' : 'success',
      });
    } catch (err) {
      showToast({
        title: 'Cloud scan failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleLocalFilesPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0) return;

    setScanning(true);
    try {
      // Pre-filter by size to hash only potential matches
      const bySize = new Map<number, File[]>();
      for (const f of fileList) {
        const list = bySize.get(f.size) ?? [];
        list.push(f);
        bySize.set(f.size, list);
      }

      const byHash = new Map<string, File[]>();
      for (const candidates of bySize.values()) {
        if (candidates.length < 2) continue;
        for (const f of candidates) {
          const digest = await sha256Hex(f);
          const list = byHash.get(digest) ?? [];
          list.push(f);
          byHash.set(digest, list);
        }
      }

      const found: DuplicateGroup[] = [];
      for (const [digest, arr] of byHash.entries()) {
        if (arr.length < 2) continue;
        const unitBytes = arr[0].size;
        found.push({
          id: digest,
          label: arr[0].name,
          signature: digest.slice(0, 12),
          format: inferFormat(arr[0].name),
          savingsBytes: unitBytes * (arr.length - 1),
          items: arr.map((f, idx) => ({
            key: `local-${digest}-${idx}-${f.name}`,
            name: f.name,
            sizeBytes: f.size,
            sizeText: formatBytes(f.size),
            format: inferFormat(f.name),
            source: 'LOCAL',
            detailText: f.webkitRelativePath || 'Selected Local File',
            isPrimary: idx === 0,
          })),
        });
      }

      setGroups(found);
      setLastScanTime(new Date().toLocaleString());
      showToast({
        title: `Scanned ${fileList.length} local file(s)`,
        description: `${found.length} identical SHA-256 duplicate group(s) detected.`,
        variant: found.length > 0 ? 'warning' : 'success',
      });
    } catch {
      showToast({ title: 'Local SHA-256 scan failed', variant: 'danger' });
    } finally {
      setScanning(false);
    }
  };

  const handleConfirmDeleteCloudCopy = async () => {
    if (!deleteTarget?.docId) return;
    setDeleting(true);
    try {
      await documentService.deleteDocument(deleteTarget.docId);
      setGroups((prev) =>
        prev
          .map((g) => ({
            ...g,
            items: g.items.filter((i) => i.docId !== deleteTarget.docId),
          }))
          .filter((g) => g.items.length >= 2)
      );
      showToast({ title: `Deleted duplicate "${deleteTarget.name}"`, variant: 'info' });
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

  const filteredGroups = useMemo(() => {
    if (activeTab === 'ALL') return groups;
    if (activeTab === 'PDF') return groups.filter((g) => g.format === 'PDF');
    if (activeTab === 'DOC') return groups.filter((g) => g.format === 'DOC' || g.format === 'DOCX');
    if (activeTab === 'PPT') return groups.filter((g) => g.format === 'PPT' || g.format === 'PPTX');
    return groups;
  }, [groups, activeTab]);

  const totalSavingsBytes = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.savingsBytes, 0),
    [filteredGroups]
  );

  // Explicitly excludes Excel & Other pills matching user preference
  const filterTabs: TabOption<FormatTab>[] = [
    { id: 'ALL', label: 'All' },
    { id: 'PDF', label: 'PDF' },
    { id: 'DOC', label: 'Word' },
    { id: 'PPT', label: 'Slides' },
  ];

  return (
    <MainLayout
      pageTitle="Duplicate File Detective"
      pageSubtitle="Find and manage duplicate files to save storage space across cloud & local folders"
    >
      <div className="space-y-6">
        {/* Clean White Dusky Aqua Detective Hero Card */}
        <div className="rounded-2xl border border-[#55A9AF] bg-[var(--surface)] p-6 shadow-[0_8px_24px_rgba(85,169,175,0.14)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              {/* Custom Aqua & Cyan Document + Magnifying Glass Illustration */}
              <div className="w-14 h-14 rounded-2xl bg-[var(--container)]/75 border border-[var(--border-strong)] text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                <FileSearch className="w-7 h-7" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-xl font-bold tracking-tight text-[var(--text)]">
                  Duplicate File Detective
                </h2>
                <p className="text-sm text-[var(--text-muted)]">
                  Find and manage duplicate files to save storage space.
                </p>

                <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 text-xs">
                  <div>
                    <p className="text-[var(--text-muted)] font-medium">Last Scan</p>
                    <p className="mt-0.5 text-sm font-semibold text-[var(--text)]">
                      {lastScanTime}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)] font-medium">Duplicate Groups</p>
                    <p className="mt-0.5 text-sm font-semibold text-[var(--text)]">
                      {filteredGroups.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)] font-medium">Potential Storage Savings</p>
                    <p className="mt-0.5 text-sm font-bold text-[#358389] dark:text-[var(--primary)]">
                      {formatBytes(totalSavingsBytes)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                loading={scanning}
                onClick={scanCloudLibrary}
                leftIcon={<Search className="w-4 h-4" />}
              >
                Scan Now
              </Button>
              <Button
                variant="secondary"
                disabled={scanning}
                onClick={() => localPickerRef.current?.click()}
                leftIcon={<FolderOpen className="w-4 h-4" />}
              >
                Scan Local Files
              </Button>
              <input
                ref={localPickerRef}
                type="file"
                multiple
                onChange={handleLocalFilesPicked}
                className="hidden"
              />
            </div>
          </div>
        </div>

        {/* Filter Tabs (No Excel / Other pills) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs options={filterTabs} value={activeTab} onChange={setActiveTab} />
          <span className="text-xs text-[var(--text-muted)]">
            Showing {filteredGroups.length} group(s)
          </span>
        </div>

        {/* Results */}
        {filteredGroups.length === 0 ? (
          <EmptyState
            title="No duplicate groups detected"
            description='Click "Scan Now" to inspect your uploaded IntelliFile documents, or "Scan Local Files" to run an exact SHA-256 check on files from your computer.'
            icon={<CopyCheck className="w-6 h-6" />}
          />
        ) : (
          <div className="space-y-4">
            {filteredGroups.map((group) => (
              <Card key={group.id} padding="md" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileFormatBadge format={group.format} compact />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text)] truncate">{group.label}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {group.items.length} matching copies • Signature `{group.signature}`
                      </p>
                    </div>
                  </div>
                  <Badge variant="aqua">Save {formatBytes(group.savingsBytes)}</Badge>
                </div>

                <div className="divide-y divide-[var(--border)]">
                  {group.items.map((item) => (
                    <div
                      key={item.key}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--text)] truncate">
                            {item.name}
                          </span>
                          {item.isPrimary && (
                            <Badge variant="success">
                              <CheckCircle2 className="w-3 h-3" />
                              Original
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {item.sizeText} • {item.detailText}
                        </p>
                      </div>

                      {item.source === 'CLOUD' && !item.isPrimary && item.docId && (
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={() => setDeleteTarget(item)}
                        >
                          Remove Copy
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteCloudCopy}
        title="Remove Duplicate Copy?"
        message={`Delete duplicate copy "${deleteTarget?.name ?? ''}" from your library? The primary copy stays intact.`}
        confirmLabel="Remove"
        danger
        loading={deleting}
      />
    </MainLayout>
  );
}
