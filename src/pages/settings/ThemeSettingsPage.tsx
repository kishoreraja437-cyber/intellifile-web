import { useEffect, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { Card, SectionHeader } from '../../components/ui';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/AuthContext';
import { useThemeStore } from '../../store/ThemeContext';
import { useToast } from '../../store/ToastContext';
import type { ThemeMode } from '../../types';

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  desc: string;
  icon: typeof Sun;
}[] = [
  {
    id: 'LIGHT',
    label: 'Light (Dusky Aqua)',
    desc: 'Crisp white surfaces on soft aqua canvas (#EFF8F8).',
    icon: Sun,
  },
  {
    id: 'DARK',
    label: 'Dark (Deep Teal)',
    desc: 'Low-glare deep teal surfaces (#112A2C) for extended reading.',
    icon: Moon,
  },
  {
    id: 'SYSTEM',
    label: 'Follow OS Preference',
    desc: 'Matches your operating system light or dark appearance.',
    icon: Monitor,
  },
];

export function ThemeSettingsPage() {
  const { user } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const { showToast } = useToast();

  const [selectedMode, setSelectedMode] = useState<ThemeMode>(theme);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    authService
      .getSettings(user.id)
      .then((res) => setSelectedMode(res.theme_mode))
      .catch(() => {});
  }, [user]);

  const applyMode = async (mode: ThemeMode) => {
    setSelectedMode(mode);
    if (mode === 'DARK' || mode === 'LIGHT') {
      setTheme(mode);
    } else {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      setTheme(prefersDark ? 'DARK' : 'LIGHT');
    }

    if (!user) return;
    setSaving(true);
    try {
      await authService.updateSettings({ user_id: user.id, theme_mode: mode });
      showToast({ title: `Theme set to ${mode.toLowerCase()}`, variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Saved locally, backend sync failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'warning',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainLayout
      pageTitle="Appearance & Theme"
      pageSubtitle="Choose your IntelliFile Dusky Aqua Light or Dark workspace appearance"
      backTo={{ label: 'Back to Profile', to: '/profile' }}
    >
      <Card padding="lg" className="max-w-2xl space-y-5">
        <SectionHeader
          title="Color Mode"
          description={saving ? 'Syncing preference...' : 'Select an appearance preset below.'}
        />
        <div className="grid grid-cols-1 gap-3">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = selectedMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => applyMode(opt.id)}
                className={`w-full text-left rounded-2xl border p-4 flex items-center justify-between gap-4 transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--container)]/45 shadow-[var(--shadow-xs)]'
                    : 'border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--primary-dark)] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text)]">{opt.label}</p>
                    <p className="text-xs text-[var(--text-muted)]">{opt.desc}</p>
                  </div>
                </div>
                {active && (
                  <span className="w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Card>
    </MainLayout>
  );
}
