import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, FileText, RefreshCw, Sparkles } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { Button, Card, Skeleton, Tabs } from '../../components/ui';
import { documentService } from '../../services/documentService';
import { useToast } from '../../store/ToastContext';
import type { DocumentDetailDto } from '../../types';

type ViewerTab = 'preview' | 'text';

export function DocumentViewerPage() {
  const { id } = useParams<{ id: string }>();
  const docId = Number(id || 0);
  const { showToast } = useToast();

  const [doc, setDoc] = useState<DocumentDetailDto | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);
  const [conversionNote, setConversionNote] = useState('');
  const [tab, setTab] = useState<ViewerTab>('preview');

  useEffect(() => {
    if (!docId) return;
    let active = true;
    setLoading(true);
    setConversionNote('');

    documentService
      .getDocumentDetail(docId)
      .then(async (detail) => {
        if (!active) return;
        setDoc(detail);
        const fmt = detail.format.toUpperCase();

        if (fmt === 'PDF') {
          setPdfPreviewUrl(detail.fileUrl);
        } else if (fmt === 'DOC' || fmt === 'DOCX') {
          setConverting(true);
          try {
            const converted = await documentService.convertToPdf(detail.id, 'word');
            if (active) setPdfPreviewUrl(converted.pdfUrl);
          } catch (err) {
            if (active) {
              setConversionNote(
                err instanceof Error
                  ? err.message
                  : 'Word preview conversion unavailable; switched to extracted text.'
              );
              setTab('text');
            }
          } finally {
            if (active) setConverting(false);
          }
        } else if (fmt === 'PPT' || fmt === 'PPTX') {
          setConverting(true);
          try {
            const converted = await documentService.convertToPdf(detail.id, 'ppt');
            if (active) setPdfPreviewUrl(converted.pdfUrl);
          } catch (err) {
            if (active) {
              setConversionNote(
                err instanceof Error
                  ? err.message
                  : 'Slide conversion unavailable; switched to extracted text.'
              );
              setTab('text');
            }
          } finally {
            if (active) setConverting(false);
          }
        } else if (detail.fileUrl && (fmt === 'TXT' || fmt === 'CSV')) {
          setPdfPreviewUrl(detail.fileUrl);
        } else {
          setTab('text');
        }
      })
      .catch((err) => {
        if (active) {
          showToast({
            title: 'Failed to open document',
            description: err instanceof Error ? err.message : undefined,
            variant: 'danger',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [docId, showToast]);

  return (
    <MainLayout
      pageTitle={doc ? doc.fileName : 'Document Viewer'}
      pageSubtitle={
        doc ? `${doc.fileType} • ${doc.fileSize} • ${doc.totalPages} pages` : 'Loading document...'
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link to={doc ? `/files/${doc.id}` : '/files'}>
              <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Back to Details
              </Button>
            </Link>
            <Tabs
              value={tab}
              onChange={setTab}
              options={[
                { id: 'preview', label: 'Visual Preview' },
                { id: 'text', label: 'Extracted Text' },
              ]}
            />
          </div>

          {doc?.fileUrl && (
            <div className="flex items-center gap-2">
              <Link to={`/ai?prompt=${encodeURIComponent(`Summarize "${doc.fileName}"`)}`}>
                <Button size="sm" variant="secondary" leftIcon={<Sparkles className="w-4 h-4" />}>
                  Ask AI About This
                </Button>
              </Link>
              <a href={doc.fileUrl} download={doc.fileName} target="_blank" rel="noreferrer">
                <Button size="sm" leftIcon={<Download className="w-4 h-4" />}>
                  Download Original
                </Button>
              </a>
            </div>
          )}
        </div>

        {loading ? (
          <Card padding="lg" className="space-y-4 h-[68vh]">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-[52vh] w-full rounded-xl" />
          </Card>
        ) : converting ? (
          <Card padding="lg" className="h-[68vh] flex flex-col items-center justify-center gap-3 text-center">
            <RefreshCw className="w-6 h-6 text-[var(--primary)] animate-spin" />
            <p className="text-sm font-semibold text-[var(--text)]">
              Converting document for browser preview via LibreOffice...
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              This renders pages faithfully right inside your browser.
            </p>
          </Card>
        ) : tab === 'preview' && pdfPreviewUrl ? (
          <Card padding="none" className="overflow-hidden">
            <iframe
              src={pdfPreviewUrl}
              title={doc?.fileName ?? 'Document Preview'}
              className="w-full h-[75vh] border-0 bg-white"
            />
          </Card>
        ) : (
          <Card padding="lg" className="space-y-4">
            {conversionNote && (
              <div className="rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3.5 py-2.5 text-xs text-[var(--warning)]">
                {conversionNote}
              </div>
            )}
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <FileText className="w-4 h-4 text-[var(--primary)]" />
              <span>Extracted Document Text</span>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-5 max-h-[65vh] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-[var(--text)]">
              {doc?.contentText?.trim()
                ? doc.contentText
                : 'No plain text content was extracted from this document. Use Download Original to inspect locally.'}
            </div>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}
