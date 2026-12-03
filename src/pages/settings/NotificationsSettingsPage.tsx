import { useEffect, useState } from 'react';
import { Bell, Moon, Save } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { Button, Card, SectionHeader, Skeleton } from '../../components/ui';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { UserSettingsDto } from '../../types';

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ title, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[var(--text)]">{title}</p>
        <p className="text-xs text-[var(--text-muted)]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-150 cursor-pointer ${
          checked ? 'bg-[var(--primary)]' : 'bg-[var(--border-strong)]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-150 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function NotificationsSettingsPage() {
  const { user } = useAuthStore();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<UserSettingsDto>({
    theme_mode: 'SYSTEM',
    important_alerts: true,
    deadline_reminders: true,
    new_doc_alerts: true,
    quiet_hours: false,
  });

  useEffect(() => {
    if (!user) return;
    let active = true;
    authService
      .getSettings(user.id)
      .then((res) => {
        if (active) setSettings(res);
      })
      .catch((err) => {
        if (active) {
          showToast({
            title: 'Could not load preferences',
            description: err instanceof Error ? err.message : undefined,
            variant: 'warning',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, showToast]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const updated = await authService.updateSettings({
        user_id: user.id,
        important_alerts: settings.important_alerts,
        deadline_reminders: settings.deadline_reminders,
        new_doc_alerts: settings.new_doc_alerts,
        quiet_hours: settings.quiet_hours,
      });
      setSettings(updated);
      showToast({ title: 'Notification preferences saved', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Try again.',
        variant: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainLayout
      pageTitle="Notification Preferences"
      pageSubtitle="Control High priority alerts, deadline reminders, and quiet hours"
    >
      <Card padding="lg" className="max-w-2xl space-y-5">
        <SectionHeader
          title="Alert Channels"
          description="Synced directly with your IntelliFile user settings."
          action={
            <Button
              size="sm"
              loading={saving}
              disabled={loading}
              onClick={handleSave}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Save Preferences
            </Button>
          }
        />

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            <ToggleRow
              title="High Priority Alerts"
              description="Highlight documents flagged as High priority across your workspace."
              checked={settings.important_alerts}
              onChange={(v) => setSettings((s) => ({ ...s, important_alerts: v }))}
            />
            <ToggleRow
              title="Deadline & Smart Reminders"
              description="Notify when AI-detected or manual document deadlines are approaching."
              checked={settings.deadline_reminders}
              onChange={(v) => setSettings((s) => ({ ...s, deadline_reminders: v }))}
            />
            <ToggleRow
              title="New Document Alerts"
              description="Show alerts when new files finish indexing and AI summary generation."
              checked={settings.new_doc_alerts}
              onChange={(v) => setSettings((s) => ({ ...s, new_doc_alerts: v }))}
            />
            <div className="pt-2 flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Moon className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>Quiet Schedule</span>
            </div>
            <ToggleRow
              title="Quiet Hours"
              description="Silence non-urgent workspace alerts during scheduled quiet hours."
              checked={settings.quiet_hours}
              onChange={(v) => setSettings((s) => ({ ...s, quiet_hours: v }))}
            />
          </div>
        )}

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
          <Bell className="w-4 h-4 text-[var(--primary)] shrink-0" />
          <span>Settings persist in MySQL `user_settings` and sync with the Android app.</span>
        </div>
      </Card>
    </MainLayout>
  );
}
