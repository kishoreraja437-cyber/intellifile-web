import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileText,
  Lightbulb,
  ListChecks,
  RefreshCw,
  Sparkles,
  Tag,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  FileFormatBadge,
  SectionHeader,
} from '../../components/ui';
import { documentService } from '../../services/documentService';
import { useToast } from '../../store/ToastContext';
import type { DocumentDetailDto, DocumentInsightDto } from '../../types';
import { ROUTES } from '../../utilities/navigation';

function extractDatesAndDeadlines(contentText: string, insight?: DocumentInsightDto | null): string[] {
  const found = new Set<string>();
  const combined = [
    contentText,
    insight?.document_overview || insight?.overview || '',
    ...(insight?.key_points ?? []),
    ...(insight?.important_insights ?? insight?.important_details ?? []),
  ].join('\n');

  const patterns = [
    /\b20\d{2}-\d{2}-\d{2}\b/g,
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+20\d{2}\b/gi,
    /\b(?:deadline|due\s*date|submit\s*by|exam\s*date|scheduled\s*on)[^.\n]{0,70}/gi,
  ];

  for (const re of patterns) {
    const matches = combined.match(re);
    if (matches) {
      for (const m of matches) {
        const clean = m.trim();
        if (clean) found.add(clean);
      }
    }
  }
  return Array.from(found).slice(0, 8);
}

/**
 * Dedicated AI Insights page for an IntelliSpace AI Vault document.
 */
export function AiInsightsPage() {
  const { id } = useParams<{ id: string }>();
  const docId = Number(id || 0);
  const { showToast } = useToast();

  const [doc, setDoc] = useState<DocumentDetailDto | null>(null);
  const [insight, setInsight] = useState<DocumentInsightDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);

  const loadData = useCallback(async () => {
    if (!docId) return;
    setLoading(true);
    try {
      const [detail, ins] = await Promise.all([
        documentService.getDocumentDetail(docId),
        documentService.getInsight(docId, false),
      ]);
      setDoc(detail);
      setInsight(ins);
    } catch (err) {
      showToast({
        title: 'Unable to load AI Insights',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [docId, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRegenerate = async () => {
    if (!docId) return;
    setRegenerating(true);
    try {
      const fresh = await documentService.getInsight(docId, true);
      setInsight(fresh);
      showToast({ title: 'AI Insights regenerated', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Regeneration failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setRegenerating(false);
    }
  };

  const extractedDates = useMemo(
    () => extractDatesAndDeadlines(doc?.contentText ?? '', insight),
    [doc?.contentText, insight]
  );

  if (loading) {
    return (
      <MainLayout
        pageTitle="AI Insights"
        backTo={{ label: 'Back to IntelliSpace', to: ROUTES.INTELLISPACE }}
      >
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </MainLayout>
    );
  }

  if (!doc) {
    return (
      <MainLayout
        pageTitle="Document Not Found"
        backTo={{ label: 'Back to IntelliSpace', to: ROUTES.INTELLISPACE }}
      >
        <Card padding="lg" className="text-center space-y-3">
          <p className="text-sm text-[var(--text-muted)]">Document not found in your AI Vault.</p>
          <Link to={ROUTES.INTELLISPACE}>
            <Button size="sm">Return to IntelliSpace</Button>
          </Link>
        </Card>
      </MainLayout>
    );
  }

  const summary = insight?.document_overview || insight?.overview || '';
  const topics = insight?.main_topics ?? [];
  const keyPoints = insight?.key_points ?? [];
  const terms = insight?.important_terms ?? [];
  const insights = insight?.important_insights ?? insight?.important_details ?? [];
  const conclusion = insight?.conclusion ?? '';

  return (
    <MainLayout
      pageTitle={`AI Insights — ${doc.fileName}`}
      pageSubtitle={`${doc.format.toUpperCase()} • ${doc.fileSize} • ${doc.totalPages} pages`}
      backTo={{ label: 'Back to IntelliSpace', to: ROUTES.INTELLISPACE }}
    >
      <div className="space-y-6">
        {/* Top Action Header */}
        <Card padding="lg" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <FileFormatBadge format={doc.format} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--text)] truncate">
                {doc.fileName}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Uploaded {doc.createdDate} • Category: {doc.category}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to={ROUTES.INTELLISPACE}>
              <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                IntelliSpace
              </Button>
            </Link>
            <Link to={`/viewer/${doc.id}`}>
              <Button variant="outline" size="sm" leftIcon={<Eye className="w-4 h-4" />}>
                View File
              </Button>
            </Link>
            <Link to={`/ai?prompt=${encodeURIComponent(`Explain key details in "${doc.fileName}"`)}`}>
              <Button variant="secondary" size="sm" leftIcon={<Sparkles className="w-4 h-4" />}>
                Ask AI Chat
              </Button>
            </Link>
            <Button
              size="sm"
              loading={regenerating}
              onClick={handleRegenerate}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Regenerate
            </Button>
          </div>
        </Card>

        {/* Summary & Main Topic */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="lg" className="lg:col-span-2 space-y-3">
            <SectionHeader
              title="Document Overview"
              action={<FileText className="w-5 h-5 text-[var(--primary)]" />}
            />
            <p className="text-sm text-[var(--text)] leading-relaxed">
              {summary || 'No document overview extracted yet. Click Regenerate to analyze this file.'}
            </p>
          </Card>

          <Card padding="lg" className="space-y-3">
            <SectionHeader
              title="Main Topic"
              action={<Tag className="w-5 h-5 text-[var(--primary)]" />}
            />
            {topics.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No topic tags identified.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {topics.map((t, idx) => (
                  <Badge key={idx} variant="aqua">
                    {t}
                  </Badge>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Important Points & Dates/Deadlines */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="lg" className="lg:col-span-2 space-y-3">
            <SectionHeader
              title="Important Points"
              action={<ListChecks className="w-5 h-5 text-[var(--primary)]" />}
            />
            {keyPoints.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No key points extracted.</p>
            ) : (
              <ul className="space-y-2 text-sm text-[var(--text)]">
                {keyPoints.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card padding="lg" className="space-y-3">
            <SectionHeader
              title="Dates & Deadlines"
              action={<CalendarClock className="w-5 h-5 text-[var(--primary)]" />}
            />
            {extractedDates.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No explicit dates or deadlines detected in this document.
              </p>
            ) : (
              <ul className="space-y-2 text-xs text-[var(--text)]">
                {extractedDates.map((d, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 font-medium"
                  >
                    {d}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* AI Insights & Important Terms */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card padding="lg" className="space-y-3">
            <SectionHeader
              title="AI-Generated Insights"
              action={<Lightbulb className="w-5 h-5 text-[var(--primary)]" />}
            />
            {insights.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No additional insights extracted.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text)]">
                {insights.map((ins, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {ins}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card padding="lg" className="space-y-3">
            <SectionHeader title="Important Terms" />
            {terms.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No technical terms extracted.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {terms.map((term, idx) => (
                  <Badge key={idx} variant="neutral">
                    {term}
                  </Badge>
                ))}
              </div>
            )}
          </Card>
        </div>
        {/* Conclusion */}
        <Card padding="lg" className="space-y-3">
          <SectionHeader
            title="Conclusion"
            action={<Sparkles className="w-5 h-5 text-[var(--primary)]" />}
          />
          <p className="text-sm text-[var(--text)] leading-relaxed">
            {conclusion || 'No conclusion extracted yet. Click Regenerate to analyze this file.'}
          </p>
        </Card>
      </div>
    </MainLayout>
  );
}
