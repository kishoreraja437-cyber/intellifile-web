import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BellPlus,
  Bookmark,
  Copy,
  Download,
  Eye,
  RefreshCw,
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
  FileFormatBadge,
  Modal,
  PriorityBadge,
  SectionHeader,
  Select,
  TextArea,
  TextInput,
} from '../../components/ui';
import { ShareDocumentModal } from '../../components/documents/ShareDocumentModal';
import { documentService } from '../../services/documentService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { DocumentDetailDto, DocumentInsightDto, PriorityKey, ReminderItemDto } from '../../types';
import { ROUTES } from '../../utilities/navigation';

export function FileDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const docId = Number(id || 0);
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { showToast } = useToast();

  const [doc, setDoc] = useState<DocumentDetailDto | null>(null);
  const [insight, setInsight] = useState<DocumentInsightDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [reminderOpen, setReminderOpen] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remDue, setRemDue] = useState('');
  const [remPriority, setRemPriority] = useState<PriorityKey>('IMPORTANT');
  const [remNote, setRemNote] = useState('');

  const loadDetailAndInsight = useCallback(async () => {
    if (!docId) return;
    setLoading(true);
    try {
      const detail = await documentService.getDocumentDetail(docId);
      setDoc(detail);
      setLoading(false);

      setLoadingInsight(true);
      try {
        const res = await documentService.getInsight(docId, false);
        setInsight(res);
      } catch {
        // Non-blocking insight load
      } finally {
        setLoadingInsight(false);
      }
    } catch (err) {
      setLoading(false);
      showToast({
        title: 'Unable to load document',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    }
  }, [docId, showToast]);

  useEffect(() => {
    void loadDetailAndInsight();
  }, [loadDetailAndInsight]);

  const handleSetPriority = async (priority: PriorityKey) => {
    if (!doc) return;
    try {
      await documentService.setPriority(doc.id, priority);
      setDoc((prev) => (prev ? { ...prev, priority } : prev));
      showToast({ title: 'Priority updated', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Failed to update priority',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    }
  };

  const handleToggleBookmark = async () => {
    if (!doc) return;
    try {
      const res = await documentService.toggleBookmark(doc.id, !doc.isBookmarked, !doc.isBookmarked);
      setDoc((prev) =>
        prev ? { ...prev, isBookmarked: res.is_bookmarked, isSaved: res.is_saved } : prev
      );
      showToast({
        title: res.is_bookmarked ? 'Document saved' : 'Removed from saved',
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

  const handleRegenerateInsight = async () => {
    if (!doc) return;
    setLoadingInsight(true);
    try {
      const fresh = await documentService.getInsight(doc.id, true);
      setInsight(fresh);
      showToast({ title: 'AI insights refreshed', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Insight generation failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setLoadingInsight(false);
    }
  };

  const handleDelete = async () => {
    if (!doc) return;
    setDeleting(true);
    try {
      await documentService.deleteDocument(doc.id);
      showToast({ title: `Deleted ${doc.fileName}`, variant: 'info' });
      navigate(ROUTES.FILES, { replace: true });
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <MainLayout pageTitle="Document Details">
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </MainLayout>
    );
  }

  if (!doc) {
    return (
      <MainLayout pageTitle="Document Not Found">
        <Card padding="lg" className="text-center space-y-3">
          <p className="text-sm text-[var(--text-muted)]">This document may have been deleted.</p>
          <Link to={ROUTES.FILES}>
            <Button size="sm">Back to My Files</Button>
          </Link>
        </Card>
      </MainLayout>
    );
  }

  const overview = insight?.document_overview || insight?.overview;
  const topics = insight?.main_topics ?? [];
  const keyPoints = insight?.key_points ?? [];
  const terms = insight?.important_terms ?? [];
  const insights = insight?.important_insights ?? insight?.important_details ?? [];

  return (
    <MainLayout
      pageTitle={doc.fileName}
      pageSubtitle={`${doc.fileType} • ${doc.fileSize} • ${doc.totalPages} pages`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={ROUTES.FILES}>
            <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Back to My Files
            </Button>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              leftIcon={<Eye className="w-4 h-4" />}
              onClick={() => navigate(`/viewer/${doc.id}`)}
            >
              Open Viewer
            </Button>
            {doc.fileUrl && (
              <a href={doc.fileUrl} download={doc.fileName} target="_blank" rel="noreferrer">
                <Button size="sm" variant="secondary" leftIcon={<Download className="w-4 h-4" />}>
                  Download
                </Button>
              </a>
            )}
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Bookmark className="w-4 h-4" />}
              onClick={handleToggleBookmark}
            >
              {doc.isBookmarked ? 'Saved' : 'Save'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Share2 className="w-4 h-4" />}
              onClick={() => setShareOpen(true)}
            >
              Share
            </Button>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<BellPlus className="w-4 h-4" />}
              onClick={() => {
                setRemTitle(`Review ${doc.fileName}`);
                setRemDue(new Date(Date.now() + 86400000).toISOString().slice(0, 16));
                setRemPriority(doc.priority ?? 'NORMAL');
                setRemNote('');
                setReminderOpen(true);
              }}
            >
              Set Reminder
            </Button>
            {doc.contentText && (
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<Copy className="w-4 h-4" />}
                onClick={async () => {
                  await navigator.clipboard.writeText(doc.contentText);
                  showToast({ title: 'Extracted text copied', variant: 'info' });
                }}
              >
                Copy Text
              </Button>
            )}
            <Button
              size="sm"
              variant="danger"
              leftIcon={<Trash2 className="w-4 h-4" />}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </Button>
          </div>
        </div>

        {/* Metadata + Priority Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card padding="lg" className="lg:col-span-1 space-y-5">
            <div className="flex items-center gap-3.5">
              <FileFormatBadge format={doc.format} />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--text)] truncate">{doc.fileName}</p>
                <PriorityBadge priority={doc.priority} />
              </div>
            </div>

            <div className="space-y-2.5 text-xs border-t border-[var(--border)] pt-4">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">Category</span>
                <span className="font-semibold text-[var(--text)]">{doc.category}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">File Size</span>
                <span className="font-semibold text-[var(--text)]">{doc.fileSize}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">Pages</span>
                <span className="font-semibold text-[var(--text)]">{doc.totalPages}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">Location</span>
                <span className="font-semibold text-[var(--text)]">{doc.location}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">Uploaded</span>
                <span className="font-semibold text-[var(--text)]">{doc.createdDate}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">Modified</span>
                <span className="font-semibold text-[var(--text)]">{doc.modifiedDate}</span>
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-4 space-y-2.5">
              <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                Assign Priority
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  size="sm"
                  variant={doc.priority === 'IMPORTANT' ? 'primary' : 'outline'}
                  onClick={() => handleSetPriority('IMPORTANT')}
                >
                  High
                </Button>
                <Button
                  size="sm"
                  variant={doc.priority === 'NORMAL' ? 'primary' : 'outline'}
                  onClick={() => handleSetPriority('NORMAL')}
                >
                  Medium
                </Button>
                <Button
                  size="sm"
                  variant={doc.priority === 'LOW' ? 'primary' : 'outline'}
                  onClick={() => handleSetPriority('LOW')}
                >
                  Low
                </Button>
              </div>
            </div>
          </Card>

          {/* 6-Section Universal AI Insights */}
          <Card padding="lg" className="lg:col-span-2 space-y-5">
            <SectionHeader
              title="Universal AI Document Insight"
              description="Overview, main topics, key points, important terms, insights, and conclusion."
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  loading={loadingInsight}
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={handleRegenerateInsight}
                >
                  Regenerate
                </Button>
              }
            />

            {loadingInsight && !insight ? (
              <div className="py-8 text-center text-sm text-[var(--text-muted)] flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--primary)] animate-pulse" />
                <span>Generating AI document insights...</span>
              </div>
            ) : !overview && keyPoints.length === 0 ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-5 text-sm text-[var(--text-muted)]">
                No AI insight summary is available for this file yet. Click{' '}
                <strong>Regenerate</strong> to analyze its content.
              </div>
            ) : (
              <div className="space-y-5 text-sm">
                {overview && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-1.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--primary-dark)]">
                      Overview
                    </h3>
                    <p className="text-[var(--text)] leading-relaxed">{overview}</p>
                  </div>
                )}

                {topics.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Main Topics
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {topics.map((topic, idx) => (
                        <Badge key={idx} variant="aqua">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {keyPoints.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Key Points
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-[var(--text)]">
                      {keyPoints.map((pt, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {insights.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Important Details & Insights
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-muted)]">
                      {insights.map((ins, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {ins}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {terms.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Key Terms
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {terms.map((term, idx) => (
                        <Badge key={idx} variant="neutral">
                          {term}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {insight?.conclusion && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--container)]/35 p-4 space-y-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--primary-dark)]">
                      Conclusion
                    </h3>
                    <p className="text-[var(--text)] leading-relaxed">{insight.conclusion}</p>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>

      <ShareDocumentModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        documentId={doc.id}
        documentTitle={doc.fileName}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Document?"
        message={`Permanently delete "${doc.fileName}"?`}
        confirmLabel="Delete"
        danger
        loading={deleting}
      />

      <Modal
        open={reminderOpen}
        onClose={() => setReminderOpen(false)}
        title="Set Document Reminder"
        description={doc.fileName}
        size="sm"
      >
        <form
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault();
            if (!user || !remTitle.trim() || !remDue) return;
            const key = `intellifile_reminders_${user.id}`;
            const existing: ReminderItemDto[] = (() => {
              try {
                const raw = localStorage.getItem(key);
                return raw ? (JSON.parse(raw) as ReminderItemDto[]) : [];
              } catch {
                return [];
              }
            })();
            const created: ReminderItemDto = {
              id: `rem-${Date.now()}`,
              title: remTitle.trim(),
              note: remNote.trim(),
              dueDate: remDue,
              priority: remPriority,
              completed: false,
              documentId: doc.id,
              documentTitle: doc.fileName,
              source: 'MANUAL',
              createdAt: new Date().toISOString(),
            };
            localStorage.setItem(key, JSON.stringify([created, ...existing]));
            setReminderOpen(false);
            showToast({ title: 'Reminder scheduled', variant: 'success' });
          }}
          className="space-y-3.5"
        >
          <TextInput
            label="Reminder Title"
            value={remTitle}
            onChange={(e) => setRemTitle(e.target.value)}
            required
          />
          <TextInput
            label="Due Date & Time"
            type="datetime-local"
            value={remDue}
            onChange={(e) => setRemDue(e.target.value)}
            required
          />
          <Select
            label="Priority"
            value={remPriority}
            onChange={(e) => setRemPriority(e.target.value as PriorityKey)}
            options={[
              { value: 'IMPORTANT', label: 'High Priority' },
              { value: 'NORMAL', label: 'Medium Priority' },
              { value: 'LOW', label: 'Low Priority' },
            ]}
          />
          <TextArea
            label="Notes (Optional)"
            rows={2}
            value={remNote}
            onChange={(e) => setRemNote(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setReminderOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Reminder</Button>
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
