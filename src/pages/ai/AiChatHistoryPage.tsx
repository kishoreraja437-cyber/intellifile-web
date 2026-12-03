import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Search, Trash2 } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  ConfirmDialog,
  EmptyState,
  Tabs,
  TextInput,
  type TabOption,
} from '../../components/ui';
import { aiService } from '../../services/aiService';
import { useToast } from '../../store/ToastContext';
import type { AiConversationDto } from '../../types';
import { ROUTES } from '../../utilities/navigation';

type HistoryCategory = 'ALL' | 'ANALYSIS' | 'SEARCH' | 'GENERAL';

export function AiChatHistoryPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [category, setCategory] = useState<HistoryCategory>('ALL');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<AiConversationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearTarget, setClearTarget] = useState<'ALL' | AiConversationDto | null>(null);
  const [clearing, setClearing] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const list = await aiService.getHistory(search.trim() || undefined, category);
      setItems(list);
    } catch (err) {
      showToast({
        title: 'Unable to load history',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [search, category, showToast]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadHistory(), 160);
    return () => window.clearTimeout(t);
  }, [loadHistory]);

  const handleConfirmClear = async () => {
    if (!clearTarget) return;
    setClearing(true);
    try {
      const id = clearTarget === 'ALL' ? undefined : clearTarget.id;
      await aiService.clearHistory(id);
      showToast({
        title: clearTarget === 'ALL' ? 'All chat history cleared' : 'Conversation deleted',
        variant: 'info',
      });
      setClearTarget(null);
      void loadHistory();
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setClearing(false);
    }
  };

  const tabs: TabOption<HistoryCategory>[] = [
    { id: 'ALL', label: 'All' },
    { id: 'ANALYSIS', label: 'Analysis' },
    { id: 'SEARCH', label: 'Search' },
    { id: 'GENERAL', label: 'General' },
  ];

  return (
    <MainLayout
      pageTitle="AI Chat History"
      pageSubtitle="Resume past document conversations or clear archived threads"
      backTo={{ label: 'Back to AI Assistant', to: ROUTES.AI }}
    >
      <div className="space-y-5">
        <Card padding="md" className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <Tabs options={tabs} value={category} onChange={setCategory} />
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-full sm:w-64">
              <TextInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search threads..."
                leftIcon={<Search className="w-4 h-4" />}
                className="h-9"
              />
            </div>
            {items.length > 0 && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="w-4 h-4" />}
                onClick={() => setClearTarget('ALL')}
              >
                Clear All
              </Button>
            )}
          </div>
        </Card>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No archived conversations"
            description="Start an AI Assistant session to see your conversation archive here."
            action={
              <Button size="sm" onClick={() => navigate(ROUTES.AI)}>
                Open AI Assistant
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((conv) => (
              <Card
                key={conv.id}
                padding="md"
                interactive
                onClick={() => navigate(`${ROUTES.AI}?conversation=${conv.id}`)}
                className="flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[var(--container)]/80 text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text)] truncate">{conv.title}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)] line-clamp-2">
                        {conv.snippet}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete thread"
                    onClick={(e) => {
                      e.stopPropagation();
                      setClearTarget(conv);
                    }}
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs text-[var(--text-subtle)]">
                  <Badge variant="aqua">{conv.category}</Badge>
                  <span>
                    {conv.dateText} • {conv.timeText}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(clearTarget)}
        onClose={() => setClearTarget(null)}
        onConfirm={handleConfirmClear}
        title={clearTarget === 'ALL' ? 'Clear All AI History?' : 'Delete Conversation?'}
        message={
          clearTarget === 'ALL'
            ? 'This will permanently delete all saved AI assistant conversations and messages.'
            : `Delete conversation "${clearTarget?.title ?? ''}"?`
        }
        confirmLabel="Delete"
        danger
        loading={clearing}
      />
    </MainLayout>
  );
}
