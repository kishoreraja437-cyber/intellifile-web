import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Lock,
  Menu,
  Mic,
  MicOff,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Badge, Button, Modal, TextInput } from '../components/ui';
import { useBackendHealth } from '../hooks/useBackendHealth';
import { useAuthStore } from '../store/AuthContext';
import { useThemeStore } from '../store/ThemeContext';
import { useToast } from '../store/ToastContext';
import { appLockStorage } from '../utilities/appLock';
import {
  PRIMARY_NAV_ITEMS,
  ROUTES,
  SYSTEM_NAV_ITEMS,
  TOOL_NAV_ITEMS,
  type NavItem,
} from '../utilities/navigation';

interface MainLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
  pageSubtitle?: string;
  backTo?: { label: string; to: string };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function SidebarNavGroup({
  title,
  items,
  collapsed,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      {!collapsed && (
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
          {title}
        </p>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.id}
            to={item.path}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                collapsed ? 'justify-center px-2' : ''
              } ${
                isActive
                  ? 'bg-[var(--container)]/85 text-[var(--primary-dark)] font-semibold border border-[var(--border-strong)]/60'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] border border-transparent'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </div>
  );
}

/**
 * Primary IntelliFile responsive workspace shell with sidebar, sticky top navbar,
 * mobile 5-tab bottom bar, and interactive Voice Assistant command dialog.
 */
export function MainLayout({
  children,
  pageTitle = 'Workspace',
  pageSubtitle,
  backTo,
}: MainLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceInput, setVoiceInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { theme, toggleTheme } = useThemeStore();
  const { user, lockApp } = useAuthStore();
  const { showToast } = useToast();
  const health = useBackendHealth();
  const navigate = useNavigate();
  const location = useLocation();

  const lockEnabled = appLockStorage.isEnabled();

  useEffect(() => {
    if (!voiceModalOpen) {
      setIsListening(false);
    }
  }, [voiceModalOpen]);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchQuery.trim();
    if (!cleaned) {
      navigate(ROUTES.FILES);
      return;
    }
    navigate(`${ROUTES.FILES}?search=${encodeURIComponent(cleaned)}`);
  };

  const executeVoiceCommand = (rawCommand: string) => {
    const cmd = rawCommand.trim();
    if (!cmd) return;
    const lower = cmd.toLowerCase();
    setVoiceModalOpen(false);
    setVoiceInput('');

    if (lower.includes('duplicate')) {
      navigate(ROUTES.DUPLICATES);
      showToast({ title: 'Opened Duplicate Detective', variant: 'info' });
    } else if (lower.includes('zip') || lower.includes('extract')) {
      navigate(ROUTES.EXTRACTOR);
      showToast({ title: 'Opened ZIP Extractor', variant: 'info' });
    } else if (lower.includes('reminder') || lower.includes('deadline')) {
      navigate(ROUTES.REMINDERS);
      showToast({ title: 'Opened Smart Reminders', variant: 'info' });
    } else if (lower.includes('saved') || lower.includes('bookmark')) {
      navigate(ROUTES.SAVED);
    } else if (lower.includes('recent')) {
      navigate(ROUTES.RECENT);
    } else if (lower.includes('storage')) {
      navigate(ROUTES.SETTINGS_STORAGE);
    } else if (lower.includes('high priority') || lower.includes('important')) {
      navigate(`${ROUTES.FILES}?priority=IMPORTANT`);
    } else if (lower.includes('medium priority') || lower.includes('normal')) {
      navigate(`${ROUTES.FILES}?priority=NORMAL`);
    } else if (lower.includes('low priority')) {
      navigate(`${ROUTES.FILES}?priority=LOW`);
    } else if (lower.startsWith('search ') || lower.startsWith('find ')) {
      const q = cmd.replace(/^(search|find)\s+/i, '').trim();
      navigate(`${ROUTES.FILES}?search=${encodeURIComponent(q)}`);
    } else {
      navigate(`${ROUTES.AI}?prompt=${encodeURIComponent(cmd)}`);
    }
  };

  const startSpeechCapture = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast({
        title: 'Voice dictation unavailable',
        description: 'Type a command below or use a Chromium/Edge browser for microphone dictation.',
        variant: 'warning',
      });
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setIsListening(true);

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        setIsListening(false);
        if (transcript) {
          setVoiceInput(transcript);
          executeVoiceCommand(transcript);
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        showToast({
          title: 'Could not hear command',
          description: 'Please check microphone permission or type your command.',
          variant: 'warning',
        });
      };
      rec.onend = () => setIsListening(false);
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen border-r border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <Link to={ROUTES.HOME} className="min-w-0 focus:outline-none">
            <BrandLogo compact={sidebarCollapsed} subtitle="Workspace" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="shrink-0 w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <SidebarNavGroup
            title="Workspace"
            items={PRIMARY_NAV_ITEMS}
            collapsed={sidebarCollapsed}
          />
          <SidebarNavGroup
            title="Smart Tools"
            items={TOOL_NAV_ITEMS}
            collapsed={sidebarCollapsed}
          />
          <SidebarNavGroup
            title="Settings & UI"
            items={SYSTEM_NAV_ITEMS}
            collapsed={sidebarCollapsed}
          />
        </nav>

        <div className="border-t border-[var(--border)] p-3 space-y-2">
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'justify-center' : 'justify-between px-2'
            } py-1 text-xs text-[var(--text-muted)]`}
          >
            <span className="inline-flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  health.status === 'connected'
                    ? 'bg-[var(--accent-mint)]'
                    : health.status === 'checking'
                      ? 'bg-[var(--warning)]'
                      : 'bg-[var(--danger)]'
                }`}
              />
              {!sidebarCollapsed &&
                (health.status === 'connected'
                  ? 'Backend Online'
                  : health.status === 'checking'
                    ? 'Checking API...'
                    : 'Backend Offline')}
            </span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            onClick={toggleTheme}
            leftIcon={theme === 'DARK' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          >
            {!sidebarCollapsed && (theme === 'DARK' ? 'Light Theme' : 'Dark Theme')}
          </Button>
        </div>
      </aside>

      {/* Tablet / Mobile Slide-over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--surface)] border-r border-[var(--border)] flex flex-col animate-drawer-enter shadow-[var(--shadow-lg)]">
            <div className="h-16 px-4 border-b border-[var(--border)] flex items-center justify-between">
              <Link to={ROUTES.HOME} onClick={() => setDrawerOpen(false)}>
                <BrandLogo subtitle="Workspace" />
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--container)]/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
              <SidebarNavGroup
                title="Workspace"
                items={PRIMARY_NAV_ITEMS}
                collapsed={false}
                onNavigate={() => setDrawerOpen(false)}
              />
              <SidebarNavGroup
                title="Smart Tools"
                items={TOOL_NAV_ITEMS}
                collapsed={false}
                onNavigate={() => setDrawerOpen(false)}
              />
              <SidebarNavGroup
                title="Settings & UI"
                items={SYSTEM_NAV_ITEMS}
                collapsed={false}
                onNavigate={() => setDrawerOpen(false)}
              />
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col overflow-x-hidden">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-2 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            {backTo && (
              <Link
                to={backTo.to}
                title={backTo.label}
                aria-label={backTo.label}
                className="hidden sm:inline-flex shrink-0 w-8 h-8 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] items-center justify-center text-[var(--text-muted)] hover:text-[var(--primary-dark)] hover:border-[var(--primary)] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </Link>
            )}
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text)] truncate">
                {pageTitle}
              </h1>
              {pageSubtitle && (
                <p className="hidden sm:block text-xs text-[var(--text-muted)] truncate">
                  {pageSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <form onSubmit={handleQuickSearchSubmit} className="hidden md:block w-60 xl:w-72">
              <TextInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents..."
                leftIcon={<Search className="w-4 h-4" />}
                aria-label="Search documents"
                className="h-9 text-xs sm:text-sm"
              />
            </form>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setVoiceModalOpen(true)}
              leftIcon={<Mic className="w-4 h-4 text-[var(--primary-dark)]" />}
              aria-label="Open Voice Assistant"
            >
              <span className="hidden sm:inline">Voice</span>
            </Button>

            {lockEnabled && (
              <button
                type="button"
                onClick={lockApp}
                title="Lock workspace"
                aria-label="Lock workspace"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)] transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}

            <Link
              to={ROUTES.REMINDERS}
              aria-label="Smart Reminders"
              className={`relative rounded-xl border p-2 transition-colors ${
                location.pathname === ROUTES.REMINDERS
                  ? 'border-[var(--primary)] bg-[var(--container)]/70 text-[var(--primary-dark)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)]'
              }`}
            >
              <Bell className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)] transition-colors cursor-pointer"
            >
              {theme === 'DARK' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to={ROUTES.PROFILE}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] pl-1.5 pr-2.5 py-1 hover:border-[var(--primary)] transition-colors"
            >
              {user?.profile_image ? (
                <img
                  src={user.profile_image}
                  alt={user.full_name}
                  className="w-7 h-7 rounded-lg object-cover border border-[var(--border)]"
                />
              ) : (
                <span className="w-7 h-7 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] text-xs font-bold flex items-center justify-center">
                  {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'I'}
                </span>
              )}
              <span className="hidden xl:inline text-xs font-semibold text-[var(--text)] max-w-[110px] truncate">
                {user?.full_name ?? 'Account'}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md px-2 grid grid-cols-5 items-center"
      >
        {PRIMARY_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'text-[var(--primary-dark)] bg-[var(--container)]/50'
                    : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel ?? item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Interactive Voice Assistant Command Modal */}
      <Modal
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        title="IntelliFile Voice Assistant"
        description="Speak or type a workspace command to jump straight to filters, tools, or AI chat."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setVoiceModalOpen(false)}>
              Cancel
            </Button>
            <Button
              leftIcon={<Sparkles className="w-4 h-4" />}
              disabled={!voiceInput.trim()}
              onClick={() => executeVoiceCommand(voiceInput)}
            >
              Run Command
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-center space-y-3">
            <button
              type="button"
              onClick={startSpeechCapture}
              className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                isListening
                  ? 'bg-[var(--danger)] text-white animate-pulse'
                  : 'bg-[var(--container)] text-[var(--primary-dark)] hover:bg-[var(--primary)] hover:text-white'
              }`}
              aria-label="Start microphone voice capture"
            >
              {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {isListening
                ? 'Listening for command...'
                : 'Click the microphone to speak, or click a quick command below.'}
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {[
                'Show High priority',
                'Open Duplicate Detective',
                'Open ZIP Extractor',
                'Show Smart Reminders',
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => executeVoiceCommand(suggestion)}
                  className="cursor-pointer"
                >
                  <Badge variant="aqua">{suggestion}</Badge>
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeVoiceCommand(voiceInput);
            }}
          >
            <TextInput
              label="Voice / Text Command"
              placeholder='e.g. "Show High priority" or "Summarize annual report"'
              value={voiceInput}
              onChange={(e) => setVoiceInput(e.target.value)}
            />
          </form>
        </div>
      </Modal>
    </div>
  );
}
