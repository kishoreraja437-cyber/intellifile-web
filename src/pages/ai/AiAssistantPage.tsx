import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Copy,
  FileText,
  History,
  MessageSquarePlus,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FileFormatBadge,
  PriorityBadge,
  Tabs,
  TextInput,
} from '../../components/ui';
import { aiService } from '../../services/aiService';
import { useToast } from '../../store/ToastContext';
import type { AiConversationDto, AiMessageDto, DocumentDto } from '../../types';
import { ROUTES } from '../../utilities/navigation';

const QUICK_PROMPTS = [
  'Show my High priority documents',
  'Summarize my recently uploaded PDF files',
  'Find documents related to notes or project report',
] as const;

export function AiAssistantPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialConvParam = Number(searchParams.get('conversation') || 0);
  const initialPromptParam = searchParams.get('prompt') || '';

  const [sideTab, setSideTab] = useState<'chats' | 'search'>('chats');
  const [history, setHistory] = useState<AiConversationDto[]>([]);
  const [activeConvId, setActiveConvId] = useState<number>(initialConvParam || 0);
  const [messages, setMessages] = useState<AiMessageDto[]>([]);
  const [promptInput, setPromptInput] = useState(initialPromptParam);
  const [sending, setSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Smart search panel state
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [docSearchResults, setDocSearchResults] = useState<DocumentDto[]>([]);
  const [searchingDocs, setSearchingDocs] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const items = await aiService.getHistory();
      setHistory(items);
    } catch {
      // Non-blocking history fetch
    }
  }, []);

  const loadConversation = useCallback(
    async (convId: number) => {
      if (!convId) {
        setMessages([]);
        return;
      }
      setLoadingMessages(true);
      try {
        const res = await aiService.getMessages(convId);
        setActiveConvId(res.conversation.id);
        setMessages(res.messages);
      } catch (err) {
        showToast({
          title: 'Could not open thread',
          description: err instanceof Error ? err.message : undefined,
          variant: 'danger',
        });
      } finally {
        setLoadingMessages(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (initialConvParam > 0) {
      void loadConversation(initialConvParam);
    }
  }, [initialConvParam, loadConversation]);

  useEffect(() => {
    if (initialPromptParam) {
      setPromptInput(initialPromptParam);
    }
  }, [initialPromptParam]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendPrompt = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;

    const optimisticUser: AiMessageDto = {
      id: Date.now(),
      sender: 'USER',
      text: clean,
      time: 'Now',
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setPromptInput('');
    setSending(true);

    try {
      const res = await aiService.sendChat({
        prompt: clean,
        conversation_id: activeConvId || undefined,
      });
      setActiveConvId(res.conversation_id);
      setMessages((prev) => [...prev, res.message]);
      void loadHistory();
    } catch (err) {
      showToast({
        title: 'AI request failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(promptInput);
  };

  const handleDocSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docSearchQuery.trim()) return;
    setSearchingDocs(true);
    try {
      const results = await aiService.searchDocuments(docSearchQuery.trim());
      setDocSearchResults(results);
    } catch (err) {
      showToast({
        title: 'Search failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setSearchingDocs(false);
    }
  };

  return (
    <MainLayout
      pageTitle="AI Document Assistant"
      pageSubtitle="Ask questions across your uploaded documents, assign priorities by prompt, or summarize files"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: Threads & Smart Doc Search */}
        <Card padding="md" className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Tabs
              value={sideTab}
              onChange={setSideTab}
              options={[
                { id: 'chats', label: 'Chats' },
                { id: 'search', label: 'Doc Search' },
              ]}
            />
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<MessageSquarePlus className="w-4 h-4" />}
              onClick={() => {
                setActiveConvId(0);
                setMessages([]);
              }}
            >
              New
            </Button>
          </div>

          {sideTab === 'chats' ? (
            <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
              {history.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                  No saved conversations yet. Start chatting to create history.
                </p>
              ) : (
                history.slice(0, 12).map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => void loadConversation(conv.id)}
                    className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      activeConvId === conv.id
                        ? 'border-[var(--primary)] bg-[var(--container)]/50'
                        : 'border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[var(--text)] truncate">{conv.title}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)] line-clamp-2">
                      {conv.snippet}
                    </p>
                    <p className="mt-1 text-[10px] text-[var(--text-subtle)]">{conv.dateText}</p>
                  </button>
                ))
              )}

              <Link to={ROUTES.AI_HISTORY} className="block pt-2">
                <Button variant="ghost" size="sm" fullWidth leftIcon={<History className="w-4 h-4" />}>
                  Manage Full History
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <form onSubmit={handleDocSearch} className="flex gap-2">
                <TextInput
                  value={docSearchQuery}
                  onChange={(e) => setDocSearchQuery(e.target.value)}
                  placeholder="Semantic / keyword query..."
                  leftIcon={<Search className="w-4 h-4" />}
                  className="h-9"
                />
                <Button type="submit" size="sm" loading={searchingDocs}>
                  Go
                </Button>
              </form>
              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                {docSearchResults.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => navigate(`/files/${doc.id}`)}
                    className="w-full text-left rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 hover:border-[var(--primary)] transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--text)] truncate">
                        {doc.title}
                      </span>
                      <PriorityBadge priority={doc.priority} />
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                      {doc.category} • {doc.size}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Right Main Conversation Stream */}
        <Card padding="none" className="lg:col-span-8 flex flex-col h-[72vh] overflow-hidden">
          <div className="border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between bg-[var(--surface-subtle)]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--container)] text-[var(--primary-dark)] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--text)]">IntelliFile AI</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Document RAG, insights & natural priority commands
                </p>
              </div>
            </div>
            {activeConvId > 0 && <Badge variant="aqua">Thread #{activeConvId}</Badge>}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {loadingMessages ? (
              <p className="text-center text-sm text-[var(--text-muted)] py-10">
                Loading messages...
              </p>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-5 py-6">
                <EmptyState
                  title="Ask IntelliFile about your workspace"
                  description="Query document contents, ask for summaries, or set High / Medium / Low priorities."
                  icon={<Sparkles className="w-6 h-6" />}
                />
                <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendPrompt(q)}
                      className="cursor-pointer"
                    >
                      <Badge variant="aqua">{q}</Badge>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.sender === 'USER';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                          : 'border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(msg.text);
                          showToast({ title: 'Copied AI response', variant: 'info' });
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--primary-dark)] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy reply</span>
                      </button>
                    )}

                    {msg.files && msg.files.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-[85%] w-full">
                        {msg.files.map((file) => (
                          <Link
                            key={file.id}
                            to={`/files/${file.id}`}
                            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 flex items-center gap-2.5 hover:border-[var(--primary)] transition-colors"
                          >
                            {file.format ? (
                              <FileFormatBadge format={file.format} compact />
                            ) : (
                              <FileText className="w-4 h-4 text-[var(--primary)]" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[var(--text)] truncate">
                                {file.title}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {file.size || 'Document'}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
                  Analyzing workspace documents...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[var(--border)] bg-[var(--surface)] p-3.5 flex items-center gap-2.5"
          >
            <div className="flex-1">
              <TextInput
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Ask a question or enter a priority command..."
                disabled={sending}
              />
            </div>
            <Button
              type="submit"
              loading={sending}
              disabled={!promptInput.trim()}
              leftIcon={<Send className="w-4 h-4" />}
            >
              Send
            </Button>
          </form>
        </Card>
      </div>
    </MainLayout>
  );
}
