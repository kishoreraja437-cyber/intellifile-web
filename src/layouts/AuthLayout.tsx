import React from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Moon, Palette, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Badge, Button } from '../components/ui';
import { useBackendHealth } from '../hooks/useBackendHealth';
import { useThemeStore } from '../store/ThemeContext';
import { ROUTES } from '../utilities/navigation';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: FolderKanban,
    title: 'Priority-First Organization',
    desc: 'Automatic High, Medium, and Low triage across PDFs, Word documents, spreadsheets, and slides.',
  },
  {
    icon: Sparkles,
    title: 'AI Document Assistant',
    desc: 'Summarize multi-page reports, ask natural questions, and capture smart follow-up reminders.',
  },
  {
    icon: ShieldCheck,
    title: 'Duplicate & Storage Hygiene',
    desc: 'Identify redundant copies, inspect archives with ZIP Extractor, and protect access with App Lock.',
  },
] as const;

/**
 * Responsive authentication & onboarding layout: split two-column experience on desktop,
 * focused centered card on mobile/tablet.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { theme, toggleTheme } = useThemeStore();
  const health = useBackendHealth();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Top compact bar */}
      <header className="h-16 px-4 sm:px-8 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-sm flex items-center justify-between">
        <Link to={ROUTES.WELCOME} className="focus:outline-none">
          <BrandLogo subtitle="Document Intelligence" />
        </Link>
        <div className="flex items-center gap-2">
          <Link to={ROUTES.DESIGN_SYSTEM}>
            <Button variant="ghost" size="sm" leftIcon={<Palette className="w-4 h-4" />}>
              <span className="hidden sm:inline">Design System</span>
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            leftIcon={theme === 'DARK' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          >
            <span className="hidden sm:inline">{theme === 'DARK' ? 'Light' : 'Dark'}</span>
          </Button>
        </div>
      </header>

      {/* Main split grid */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Desktop branding panel */}
        <section className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow-sm)] space-y-8">
          <div className="space-y-4">
            <Badge variant="aqua">IntelliFile Workspace • Web Edition</Badge>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--text)] leading-tight">
              Your documents, organized with calm clarity.
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Synchronized directly with your IntelliFile PHP backend and MySQL library — adapted cleanly for widescreen desktop productivity.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4"
                >
                  <div className="shrink-0 w-9 h-9 rounded-xl bg-[var(--container)]/80 text-[var(--primary-dark)] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text)]">{item.title}</h2>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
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
              API Status: {health.status === 'connected' ? 'Connected' : health.status}
            </span>
            <Link to={ROUTES.HOME} className="font-semibold text-[var(--primary-dark)] hover:underline">
              Open Workspace Shell →
            </Link>
          </div>
        </section>

        {/* Auth Form Card */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-md)]">
            <div className="mb-6">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text)]">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>}
            </div>
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}
