import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Copy,
  FileText,
  History,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { AiMessageContent } from '../../components/ai/AiMessageContent';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FileFormatBadge,
  Modal,
  PriorityBadge,
  Select,
  Skeleton,
  Tabs,
  TextInput,
} from '../../components/ui';
import { aiService } from '../../services/aiService';
import { documentService } from '../../services/documentService';
import { useToast } from '../../store/ToastContext';
import type { AiConversationDto, AiMessageDto, DocumentDto, DocumentInsightDto } from '../../types';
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
  const [chatError, setChatError] = useState<{ message: string; prompt: string } | null>(null);

  // Smart search panel state
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [docSearchResults, setDocSearchResults] = useState<DocumentDto[]>([]);
  const [searchingDocs, setSearchingDocs] = useState(false);

  // Direct Document Summarizer modal
  const [sumModalOpen, setSumModalOpen] = useState(false);
  const [libraryDocs, setLibraryDocs] = useState<DocumentDto[]>([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [summaryResult, setSummaryResult] = useState<DocumentInsightDto | null>(null);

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

  const sendPrompt = async (text: string, skipOptimisticUser = false) => {
    const clean = text.trim();
    if (!clean || sending) return;

    setChatError(null);
    if (!skipOptimisticUser) {
      const optimisticUser: AiMessageDto = {
        id: Date.now(),
        sender: 'USER',
        text: clean,
        time: 'Now',
      };
      setMessages((prev) => [...prev, optimisticUser]);
    }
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
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Assistant.';
      setChatError({ message: msg, prompt: clean });
      showToast({
        title: 'AI request failed',
        description: msg,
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
                      {conv.snippet.replace(/[*#`]/g, '')}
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
                  Smart document assistant
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {activeConvId > 0 && <Badge variant="aqua">Thread #{activeConvId}</Badge>}
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<FileText className="w-3.5 h-3.5" />}
                onClick={() => {
                  setSumModalOpen(true);
                  setSummaryResult(null);
                  documentService
                    .listDocuments({ sort: 'recent' })
                    .then((docs) => {
                      setLibraryDocs(docs);
                      if (docs[0] && !selectedDocId) setSelectedDocId(String(docs[0].id));
                    })
                    .catch(() => {});
                }}
              >
                Summarize Doc
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {loadingMessages ? (
              <div className="space-y-4 py-2">
                <div className="flex justify-end">
                  <Skeleton className="h-10 w-56 rounded-2xl" />
                </div>
                <div className="flex justify-start">
                  <Skeleton className="h-24 w-3/4 rounded-2xl" />
                </div>
                <div className="flex justify-end">
                  <Skeleton className="h-10 w-44 rounded-2xl" />
                </div>
                <div className="flex justify-start">
                  <Skeleton className="h-16 w-2/3 rounded-2xl" />
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-5 py-6">
                <EmptyState
                  title="Ask IntelliFile"
                  description="Ask about your files, summaries, or priorities."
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
                      className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                          : 'border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]'
                      }`}
                    >
                      <AiMessageContent text={msg.text} />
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
                      <div className="flex flex-col gap-3 max-w-[92%] w-full">
                        {msg.files.map((file, fIdx) => {
                          const hasPage = typeof file.page === 'number' && file.page > 0;
                          const hasPara = typeof file.paragraph_num === 'number' && file.paragraph_num > 0;
                          const hasLines = typeof file.line_start === 'number' && file.line_start > 0;
                          const lineLabel = hasLines
                            ? file.line_end && file.line_end > file.line_start!
                              ? `Lines ${file.line_start}–${file.line_end}`
                              : `Line ${file.line_start}`
                            : 'Not Available';
                          const cleanSnippet = (file.snippet || '')
                            .replace(/---\s*Page\s*\d+\s*---/gi, '')
                            .trim();
                          const targetUrl =
                            file.format?.toUpperCase() === 'PDF' && file.file_url && hasPage
                              ? `${file.file_url}#page=${file.page}`
                              : null;

                          return (
                            <div
                              key={`${file.id}-${fIdx}`}
                              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-sm flex flex-col gap-3"
                            >
                              <div className="flex items-center gap-3">
                                {file.format ? (
                                  <FileFormatBadge format={file.format} compact />
                                ) : (
                                  <FileText className="w-5 h-5 text-[var(--primary)] shrink-0" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-[var(--text)] truncate">
                                    {file.title}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                                    <span>{file.source || 'IntelliSpace'}</span>
                                    <span>·</span>
                                    <span>{file.format || 'Document'}</span>
                                    {file.size && (
                                      <>
                                        <span>·</span>
                                        <span>{file.size}</span>
                                      </>
                                    )}
                                    {file.priority && <PriorityBadge priority={file.priority} />}
                                  </div>
                                </div>
                                <Link
                                  to={`/files/${file.id}`}
                                  className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors"
                                >
                                  Open
                                </Link>
                              </div>

                              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 flex flex-col gap-2.5">
                                <p className="text-xs font-semibold text-[var(--primary)]">
                                  Retrieved Source Location
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                  <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2">
                                    <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                                      Page Number
                                    </p>
                                    <p className="text-xs font-semibold text-[var(--text)] mt-0.5">
                                      {hasPage ? `Page ${file.page}` : 'Not Available'}
                                    </p>
                                  </div>
                                  <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2">
                                    <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                                      Paragraph
                                    </p>
                                    <p className="text-xs font-semibold text-[var(--text)] mt-0.5">
                                      {hasPara ? `Paragraph ${file.paragraph_num}` : 'Not Available'}
                                    </p>
                                  </div>
                                </div>
                                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2">
                                  <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                                    Line Reference
                                  </p>
                                  <p className="text-xs font-semibold text-[var(--text)] mt-0.5">
                                    {lineLabel}
                                  </p>
                                </div>
                                {file.section_heading && (
                                  <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2">
                                    <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                                      Section
                                    </p>
                                    <p className="text-xs font-semibold text-[var(--text)] mt-0.5 truncate">
                                      {file.section_heading}
                                    </p>
                                  </div>
                                )}
                                {cleanSnippet && (
                                  <div className="pt-0.5">
                                    <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)] mb-1">
                                      Matching Content
                                    </p>
                                    <p className="text-xs text-[var(--text)] leading-relaxed whitespace-pre-wrap break-words line-clamp-4">
                                      “{cleanSnippet}”
                                    </p>
                                  </div>
                                )}
                                {targetUrl ? (
                                  <a
                                    href={targetUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-0.5 w-full inline-flex items-center justify-center rounded-xl bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity"
                                  >
                                    {`Open at Page ${file.page}`}
                                  </a>
                                ) : (
                                  <Link
                                    to={`/files/${file.id}`}
                                    className="mt-0.5 w-full inline-flex items-center justify-center rounded-xl bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity"
                                  >
                                    {hasPage ? `Open at Page ${file.page}` : 'Open Document'}
                                  </Link>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--text-muted)] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--primary)] animate-pulse" />
                  <span>Querying RAG knowledge base & language engine...</span>
                </div>
              </div>
            )}
            {chatError && (
              <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[var(--danger)] font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{chatError.message}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void sendPrompt(chatError.prompt, true)}
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                >
                  Retry
                </Button>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[var(--border)] bg-[var(--surface)] p-3.5 flex flex-wrap sm:flex-nowrap items-center gap-2.5"
          >
            <div className="flex-1 min-w-[180px]">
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

      <Modal
        open={sumModalOpen}
        onClose={() => setSumModalOpen(false)}
        title="Summarize a Workspace Document"
        description="Generates or retrieves the Universal 6-Section Insight via /api/ai/summarize.php."
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 w-full">
              <Select
                label="Choose Document"
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                options={
                  libraryDocs.length === 0
                    ? [{ value: '', label: 'No uploaded documents found' }]
                    : libraryDocs.map((d) => ({ value: String(d.id), label: d.title }))
                }
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                loading={summarizing}
                disabled={!selectedDocId}
                leftIcon={<Sparkles className="w-4 h-4" />}
                onClick={async () => {
                  if (!selectedDocId) return;
                  setSummaryError('');
                  setSummarizing(true);
                  try {
                    const res = await aiService.summarizeDocument(Number(selectedDocId), false);
                    setSummaryResult(res);
                  } catch (err) {
                    const msg = err instanceof Error ? err.message : 'Summarization failed.';
                    setSummaryError(msg);
                    showToast({
                      title: 'Summarization failed',
                      description: msg,
                      variant: 'danger',
                    });
                  } finally {
                    setSummarizing(false);
                  }
                }}
              >
                Summarize
              </Button>
              {summaryResult && (
                <Button
                  variant="secondary"
                  loading={summarizing}
                  leftIcon={<RefreshCw className="w-4 h-4" />}
                  onClick={async () => {
                    if (!selectedDocId) return;
                    setSummaryError('');
                    setSummarizing(true);
                    try {
                      const res = await aiService.summarizeDocument(Number(selectedDocId), true);
                      setSummaryResult(res);
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : 'Regeneration failed.';
                      setSummaryError(msg);
                    } finally {
                      setSummarizing(false);
                    }
                  }}
                >
                  Retry
                </Button>
              )}
            </div>
          </div>

          {summaryError && (
            <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger)] flex items-center justify-between gap-2">
              <span>{summaryError}</span>
            </div>
          )}

          {summaryResult && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3 text-sm max-h-[45vh] overflow-y-auto">
              {(summaryResult.document_overview || summaryResult.overview) && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--primary-dark)]">
                    Overview
                  </p>
                  <p className="mt-1 text-[var(--text)] leading-relaxed">
                    {summaryResult.document_overview || summaryResult.overview}
                  </p>
                </div>
              )}
              {summaryResult.main_topics && summaryResult.main_topics.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Main Topics
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {summaryResult.main_topics.map((t, i) => (
                      <Badge key={i} variant="aqua">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {summaryResult.key_points && summaryResult.key_points.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Key Points
                  </p>
                  <ul className="mt-1 list-disc pl-5 space-y-1 text-[var(--text)]">
                    {summaryResult.key_points.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}
              {(summaryResult.important_insights || summaryResult.important_details)?.length ? (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Important Details & Insights
                  </p>
                  <ul className="mt-1 list-disc pl-5 space-y-1 text-[var(--text-muted)]">
                    {(summaryResult.important_insights || summaryResult.important_details || []).map(
                      (ins, i) => (
                        <li key={i}>{ins}</li>
                      )
                    )}
                  </ul>
                </div>
              ) : null}
              {summaryResult.important_terms && summaryResult.important_terms.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Important Terms
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {summaryResult.important_terms.map((term, i) => (
                      <Badge key={i} variant="neutral">
                        {term}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {summaryResult.conclusion && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--primary-dark)]">
                    Conclusion
                  </p>
                  <p className="mt-1 text-[var(--text)]">{summaryResult.conclusion}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </MainLayout>
  );
}
