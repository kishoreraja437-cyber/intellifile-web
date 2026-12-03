import { useRef, useState } from 'react';
import { unzipSync } from 'fflate';
import { Download, Eye, FileArchive, FileText, Folder, UploadCloud } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { Badge, Button, Card, EmptyState, Modal, SectionHeader } from '../../components/ui';
import { useToast } from '../../store/ToastContext';
import { formatBytes } from '../../utilities/fileFormatting';

interface ExtractedEntry {
  path: string;
  name: string;
  isDir: boolean;
  bytes: Uint8Array;
  size: number;
}

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'csv',
  'json',
  'xml',
  'html',
  'css',
  'js',
  'ts',
  'log',
  'yml',
  'yaml',
]);

export function ZipExtractorPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { showToast } = useToast();

  const [archiveName, setArchiveName] = useState('');
  const [archiveSize, setArchiveSize] = useState(0);
  const [entries, setEntries] = useState<ExtractedEntry[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [previewEntry, setPreviewEntry] = useState<ExtractedEntry | null>(null);

  const handleZipFile = async (file: File | null) => {
    if (!file) return;
    setExtracting(true);
    try {
      const buffer = new Uint8Array(await file.arrayBuffer());
      const unpacked = unzipSync(buffer);
      const parsed: ExtractedEntry[] = Object.entries(unpacked)
        .map(([path, bytes]) => {
          const isDir = path.endsWith('/');
          const clean = path.replace(/\/$/, '');
          const name = clean.split('/').pop() || path;
          return {
            path,
            name,
            isDir,
            bytes,
            size: bytes.byteLength,
          };
        })
        .sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.path.localeCompare(b.path));

      setArchiveName(file.name);
      setArchiveSize(file.size);
      setEntries(parsed);
      showToast({
        title: `Extracted ${parsed.filter((e) => !e.isDir).length} file(s)`,
        description: file.name,
        variant: 'success',
      });
    } catch {
      showToast({
        title: 'Invalid or encrypted ZIP archive',
        description: 'Please choose a standard unencrypted .zip file.',
        variant: 'danger',
      });
    } finally {
      setExtracting(false);
    }
  };

  const downloadEntry = (entry: ExtractedEntry) => {
    const copy = new Uint8Array(entry.bytes);
    const blob = new Blob([copy], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = entry.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const isTextPreviewable = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase() ?? '';
    return TEXT_EXTENSIONS.has(ext);
  };

  return (
    <MainLayout
      pageTitle="ZIP Extractor"
      pageSubtitle="Inspect .zip archives, browse nested folders, preview text files, and download entries"
    >
      <div className="space-y-6">
        <Card padding="lg" className="space-y-4">
          <SectionHeader
            title="Select Archive (.zip)"
            description="Archives are unpacked client-side inside your browser with zero wait time."
            action={
              entries.length > 0 ? (
                <Badge variant="aqua">
                  {entries.filter((e) => !e.isDir).length} files • {formatBytes(archiveSize)}
                </Badge>
              ) : undefined
            }
          />

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleZipFile(e.dataTransfer.files?.[0] ?? null);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] p-8 text-center hover:border-[var(--primary)] transition-colors cursor-pointer space-y-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,application/zip"
              onChange={(e) => {
                void handleZipFile(e.target.files?.[0] ?? null);
                e.target.value = '';
              }}
              className="hidden"
            />
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--container)]/80 text-[var(--primary-dark)] flex items-center justify-center">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-[var(--text)]">
              {extracting
                ? 'Unpacking archive...'
                : archiveName
                  ? `Loaded: ${archiveName} (click to open another)`
                  : 'Drop a .zip archive here or click to browse'}
            </p>
            <p className="text-xs text-[var(--text-muted)]">Supports nested directories and instant file download.</p>
          </div>
        </Card>

        {entries.length === 0 ? (
          <EmptyState
            title="No archive opened"
            description="Choose any .zip file above to inspect its directory structure and extract files."
            icon={<FileArchive className="w-6 h-6" />}
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-subtle)] flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Archive Contents ({entries.length} entries)
              </span>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {entries.map((entry) => (
                <div
                  key={entry.path}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {entry.isDir ? (
                      <Folder className="w-4 h-4 text-[var(--primary)] shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text)] truncate">{entry.path}</p>
                      {!entry.isDir && (
                        <p className="text-xs text-[var(--text-muted)]">{formatBytes(entry.size)}</p>
                      )}
                    </div>
                  </div>

                  {!entry.isDir && (
                    <div className="flex items-center gap-2 shrink-0">
                      {isTextPreviewable(entry.name) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => setPreviewEntry(entry)}
                        >
                          Preview
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Download className="w-3.5 h-3.5" />}
                        onClick={() => downloadEntry(entry)}
                      >
                        Extract
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <Modal
        open={Boolean(previewEntry)}
        onClose={() => setPreviewEntry(null)}
        title={previewEntry?.name ?? 'File Preview'}
        description={previewEntry ? `${previewEntry.path} (${formatBytes(previewEntry.size)})` : ''}
        size="lg"
      >
        {previewEntry && (
          <pre className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs leading-relaxed text-[var(--text)] max-h-[60vh] overflow-auto whitespace-pre-wrap">
            {new TextDecoder().decode(previewEntry.bytes)}
          </pre>
        )}
      </Modal>
    </MainLayout>
  );
}
