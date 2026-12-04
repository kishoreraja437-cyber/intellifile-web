import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  ConfirmDialog,
  EmptyState,
  FileFormatBadge,
  TextInput,
} from '../../components/ui';
import { aiService } from '../../services/aiService';
import { documentService } from '../../services/documentService';
import { authService } from '../../services/authService';
import { notifyNewDocumentAdded } from '../../utilities/webNotifications';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { DocumentDto } from '../../types';
import { formatRelativeDate } from '../../utilities/fileFormatting';

const ACCEPTED_EXTENSIONS = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'txt']);
const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB (matches PHP upload.php)

interface UploadQueueItem {
  id: string;
  name: string;
  progress: number;
  status: 'UPLOADING' | 'INDEXING' | 'INDEXED' | 'FAILED';
  error?: string;
}

function getIndexingBadge(doc: DocumentDto) {
  const status = (doc.insight_status || '').toUpperCase();
  if (status === 'READY') {
    return (
      <Badge variant="success">
        <CheckCircle2 className="w-3 h-3" />
        Indexed
      </Badge>
    );
  }
  if (status === 'FAILED' || doc.insight_error) {
    return (
      <Badge variant="danger">
        <AlertCircle className="w-3 h-3" />
        Failed
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <Loader2 className="w-3 h-3 animate-spin" />
      Processing
    </Badge>
  );
}

/**
 * IntelliSpace (AI Document Vault):
 * Supports multi-file drag-and-drop upload, real text extraction & RAG indexing,
 * natural-language content search, AI Insights navigation, viewing, and deletion.
 */
export function IntelliSpacePage() {
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [docs, setDocs] = useState<DocumentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [aiSearchMode, setAiSearchMode] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState<DocumentDto[] | null>(null);
  const [searchingAi, setSearchingAi] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DocumentDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadVaultDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const list = await documentService.listDocuments({ sort: 'recent' });
      setDocs(list);
    } catch (err) {
      showToast({
        title: 'Unable to load AI Vault',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadVaultDocuments();
  }, [loadVaultDocuments]);

  const indexedCount = useMemo(
    () => docs.filter((d) => (d.insight_status || '').toUpperCase() === 'READY').length,
    [docs]
  );

  const processFiles = async (fileList: File[]) => {
    if (fileList.length === 0) return;

    for (const file of fileList) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const qId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      if (!ACCEPTED_EXTENSIONS.has(ext)) {
        setQueue((prev) => [
          {
            id: qId,
            name: file.name,
            progress: 0,
            status: 'FAILED',
            error: `Unsupported format (.${ext || 'unknown'}).`,
          },
          ...prev,
        ]);
        continue;
      }

      if (file.size > MAX_FILE_BYTES) {
        setQueue((prev) => [
          {
            id: qId,
            name: file.name,
            progress: 0,
            status: 'FAILED',
            error: 'Exceeds 25 MB maximum file size.',
          },
          ...prev,
        ]);
        continue;
      }

      setQueue((prev) => [
        { id: qId, name: file.name, progress: 0, status: 'UPLOADING' },
        ...prev,
      ]);

      try {
        const uploadedDoc = await documentService.uploadDocument({
          file,
          user_id: user?.id,
          title: file.name,
          category: 'General',
          location: 'IntelliSpace AI Vault',
          onProgress: (pct) => {
            setQueue((prev) =>
              prev.map((item) =>
                item.id === qId
                  ? {
                      ...item,
                      progress: pct,
                      status: pct >= 100 ? 'INDEXING' : 'UPLOADING',
                    }
                  : item
              )
            );
          },
        });

        setQueue((prev) =>
          prev.map((item) =>
            item.id === qId ? { ...item, progress: 100, status: 'INDEXED' } : item
          )
        );
        showToast({
          title: `${file.name} indexed`,
          description: 'Text extracted & AI Insights generated.',
          variant: 'success',
        });
        if (user?.id) {
          authService
            .getSettings(user.id)
            .then((settings) => {
              if (settings?.new_doc_alerts !== false) {
                notifyNewDocumentAdded(uploadedDoc?.title || file.name, uploadedDoc?.id);
              }
            })
            .catch(() => {
              notifyNewDocumentAdded(uploadedDoc?.title || file.name, uploadedDoc?.id);
            });
        } else {
          notifyNewDocumentAdded(uploadedDoc?.title || file.name, uploadedDoc?.id);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upload or indexing failed.';
        setQueue((prev) =>
          prev.map((item) =>
            item.id === qId ? { ...item, status: 'FAILED', error: msg } : item
          )
        );
        showToast({
          title: `Failed: ${file.name}`,
          description: msg,
          variant: 'danger',
        });
      }
    }

    await loadVaultDocuments();
  };

  const handleAiContentSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setAiSearchMode(false);
      setAiSearchResults(null);
      return;
    }

    setSearchingAi(true);
    setAiSearchMode(true);
    try {
      const results = await aiService.searchDocuments(q);
      setAiSearchResults(results);
    } catch (err) {
      showToast({
        title: 'AI content search failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setSearchingAi(false);
    }
  };

  const displayedDocs = useMemo(() => {
    if (aiSearchMode && aiSearchResults !== null) {
      return aiSearchResults;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.content_text ?? '').toLowerCase().includes(q) ||
        (d.insight_overview ?? '').toLowerCase().includes(q)
    );
  }, [docs, searchQuery, aiSearchMode, aiSearchResults]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await documentService.deleteDocument(deleteTarget.id);
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      if (aiSearchResults) {
        setAiSearchResults((prev) => (prev ? prev.filter((d) => d.id !== deleteTarget.id) : null));
      }
      showToast({ title: `Removed "${deleteTarget.title}" from AI Vault`, variant: 'info' });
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

  return (
    <MainLayout
      pageTitle="AI Document Vault"
      pageSubtitle="Upload documents for automatic text extraction, RAG indexing, and AI Insights"
    >
      <div className="space-y-6">
        {/* Vault Header + Upload Dropzone */}
        <Card padding="lg" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[var(--container)]/80 border border-[var(--border-strong)] text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[var(--text)]">IntelliSpace AI Vault</h2>
                  <Badge variant="aqua">{indexedCount} Indexed</Badge>
                  <Badge variant="neutral">{docs.length} Total</Badge>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                  Supports PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, and TXT (up to 25 MB each).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadVaultDocuments()}
                leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </Button>
              <Button
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<UploadCloud className="w-4 h-4" />}
              >
                Upload Documents
              </Button>
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void processFiles(Array.from(e.dataTransfer.files ?? []));
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
              dragging
                ? 'border-[var(--primary)] bg-[var(--container)]/40'
                : 'border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:border-[var(--primary)]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt"
              onChange={(e) => {
                void processFiles(Array.from(e.target.files ?? []));
                e.target.value = '';
              }}
              className="hidden"
            />
            <p className="text-sm font-semibold text-[var(--text)]">
              Drag and drop one or multiple documents here, or click to browse
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Files are uploaded, text-extracted, analyzed by AI, and indexed into your personal vault.
            </p>
          </div>

          {/* Active / Recent Upload Queue */}
          {queue.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                <span>Upload & Indexing Activity</span>
                <button
                  type="button"
                  onClick={() => setQueue([])}
                  className="hover:text-[var(--text)] cursor-pointer"
                >
                  Clear list
                </button>
              </div>
              <div className="space-y-2">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[var(--text)] truncate">{item.name}</p>
                      {item.error && <p className="text-[var(--danger)]">{item.error}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.status === 'UPLOADING' && (
                        <Badge variant="info">Uploading {item.progress}%</Badge>
                      )}
                      {item.status === 'INDEXING' && (
                        <Badge variant="warning">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Extracting & Analyzing...
                        </Badge>
                      )}
                      {item.status === 'INDEXED' && (
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3" />
                          Indexed
                        </Badge>
                      )}
                      {item.status === 'FAILED' && (
                        <Badge variant="danger">
                          <AlertCircle className="w-3 h-3" />
                          Failed
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Intelligent Content Search Bar */}
        <Card padding="md">
          <form onSubmit={handleAiContentSearch} className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1">
              <TextInput
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) {
                    setAiSearchMode(false);
                    setAiSearchResults(null);
                  }
                }}
                placeholder='Search Vault Files by name or content (e.g. "database normalization" or "SQL queries")...'
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" loading={searchingAi} leftIcon={<Sparkles className="w-4 h-4" />}>
                AI Search
              </Button>
              {aiSearchMode && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchQuery('');
                    setAiSearchMode(false);
                    setAiSearchResults(null);
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </form>
        </Card>

        {/* Document List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : displayedDocs.length === 0 ? (
          <EmptyState
            title={aiSearchMode ? 'No matching content found' : 'Your AI Vault is empty'}
            description={
              aiSearchMode
                ? 'Try different keywords or phrases from inside your uploaded documents.'
                : 'Upload PDFs, Word documents, PowerPoints, spreadsheets, or text files above to generate AI Insights.'
            }
            icon={<Database className="w-6 h-6" />}
            action={
              !aiSearchMode ? (
                <Button size="sm" onClick={() => fileInputRef.current?.click()}>
                  Upload First Document
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedDocs.map((doc) => (
              <Card key={doc.id} padding="md" className="flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <FileFormatBadge format={doc.format} compact />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text)] truncate">{doc.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {doc.format.toUpperCase()} • {doc.file_size || doc.size || '—'} •{' '}
                        {doc.dateText || formatRelativeDate(doc.created_at)}
                      </p>
                    </div>
                  </div>
                  {getIndexingBadge(doc)}
                </div>

                {(doc.document_overview || doc.insight_overview || (doc as { snippet?: string }).snippet) && (
                  <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                    {doc.document_overview ||
                      doc.insight_overview ||
                      (doc as { snippet?: string }).snippet}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                  <Link to={`/intellispace/insights/${doc.id}`}>
                    <Button size="sm" leftIcon={<Sparkles className="w-3.5 h-3.5" />}>
                      AI Insights
                    </Button>
                  </Link>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => navigate(`/viewer/${doc.id}`)}
                    >
                      View
                    </Button>
                    <button
                      type="button"
                      title="Delete document"
                      aria-label={`Delete ${doc.title}`}
                      onClick={() => setDeleteTarget(doc)}
                      className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Document from AI Vault?"
        message={`This permanently removes "${deleteTarget?.title ?? ''}" and its indexed AI insights.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </MainLayout>
  );
}
