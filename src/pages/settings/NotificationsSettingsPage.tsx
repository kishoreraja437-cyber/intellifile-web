import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, CheckCircle2, Moon, ShieldAlert } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { Badge, Button, Card, PriorityBadge, SectionHeader, Skeleton } from '../../components/ui';
import { authService } from '../../services/authService';
import {
  getBrowserNotificationPermission,
  getPermissionStatusLabel,
  requestBrowserNotificationPermission,
  showBrowserNotification,
  type BrowserPermissionState,
} from '../../utilities/webNotifications';
import { documentService } from '../../services/documentService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { DocumentDto, ReminderItemDto, UserSettingsDto } from '../../types';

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

/**
 * Notification preferences synced with MySQL user_settings (auto-save on toggle matching Android),
 * browser Notification API integration, and active workspace alert feed.
 */
export function NotificationsSettingsPage() {
  const { user } = useAuthStore();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [highDocs, setHighDocs] = useState<DocumentDto[]>([]);
  const [browserPermission, setBrowserPermission] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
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
    Promise.all([
      authService.getSettings(user.id),
      documentService.listDocuments({ priority: 'IMPORTANT' }).catch(() => [] as DocumentDto[]),
    ])
      .then(([res, docs]) => {
        if (!active) return;
        setSettings(res);
        setHighDocs(docs.slice(0, 5));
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

  const upcomingReminders = useMemo<ReminderItemDto[]>(() => {
    if (!user) return [];
    try {
      const raw = localStorage.getItem(`intellifile_reminders_${user.id}`);
      const list = raw ? (JSON.parse(raw) as ReminderItemDto[]) : [];
      return list.filter((r) => !r.completed).slice(0, 4);
    } catch {
      return [];
    }
  }, [user]);

  const handleToggleChange = async (patch: Partial<UserSettingsDto>) => {
    if (!user) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    setSaving(true);
    try {
      const updated = await authService.updateSettings({
        user_id: user.id,
        important_alerts: next.important_alerts,
        deadline_reminders: next.deadline_reminders,
        new_doc_alerts: next.new_doc_alerts,
        quiet_hours: next.quiet_hours,
      });
      setSettings(updated);
      showToast({ title: 'Notification preference updated', variant: 'success', durationMs: 2200 });
    } catch (err) {
      showToast({
        title: 'Failed to sync preference',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const requestBrowserNotifications = async () => {
    const current = getBrowserNotificationPermission();
    if (current === 'unsupported') {
      showToast({ title: 'Browser notifications unsupported', variant: 'warning' });
      return;
    }
    if (current === 'denied') {
      setBrowserPermission('denied');
      showToast({
        title: 'Notifications are blocked',
        description: 'Open your browser site settings (lock icon in the address bar) and allow Notifications.',
        variant: 'warning',
      });
      return;
    }
    const perm = await requestBrowserNotificationPermission();
    setBrowserPermission(perm);
    if (perm === 'granted') {
      await showBrowserNotification({
        title: 'IntelliFile – Notifications Enabled',
        body: 'You will receive browser popups for Smart AI Reminders and New Document Alerts.',
        tag: 'intellifile-enabled',
        url: '/settings/notifications',
      });
      showToast({ title: 'Browser notifications enabled', variant: 'success' });
    } else if (perm === 'denied') {
      showToast({
        title: 'Browser notification permission denied',
        description: 'Allow notifications in browser site settings if needed later.',
        variant: 'warning',
      });
    }
  };

  const sendTestNotification = async () => {
    const shown = await showBrowserNotification({
      title: 'IntelliFile – Test Notification',
      body: 'Browser popup notifications are working! Smart AI Reminders and New Document Alerts will appear here.',
      tag: `intellifile-test-${Date.now()}`,
      url: '/reminders',
    });
    if (shown) {
      showToast({ title: 'Test notification sent', variant: 'success' });
    } else {
      showToast({
        title: 'Cannot send test notification',
        description: 'Please enable browser notification permission first.',
        variant: 'warning',
      });
    }
  };

  return (
    <MainLayout
      pageTitle="Notifications & Alert Preferences"
      pageSubtitle="Auto-saved alert channels, browser desktop notifications, and active workspace alerts"
      backTo={{ label: 'Back to Profile', to: '/profile' }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card padding="lg" className="lg:col-span-7 space-y-5">
          <SectionHeader
            title="Alert Channels"
            description="Changes sync automatically with your MySQL user settings."
            action={
              <Badge variant={saving ? 'warning' : 'success'}>
                {saving ? 'Syncing...' : 'Synced'}
              </Badge>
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
                onChange={(v) => void handleToggleChange({ important_alerts: v })}
              />
              <ToggleRow
                title="Deadline & Smart Reminders"
                description="Notify when AI-detected or manual document deadlines are approaching."
                checked={settings.deadline_reminders}
                onChange={(v) => void handleToggleChange({ deadline_reminders: v })}
              />
              <ToggleRow
                title="New Document Alerts"
                description="Show alerts when new files finish indexing and AI summary generation."
                checked={settings.new_doc_alerts}
                onChange={(v) => void handleToggleChange({ new_doc_alerts: v })}
              />
              <div className="pt-2 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Moon className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>Quiet Schedule</span>
              </div>
              <ToggleRow
                title="Quiet Hours"
                description="Silence non-urgent workspace alerts during scheduled quiet hours."
                checked={settings.quiet_hours}
                onChange={(v) => void handleToggleChange({ quiet_hours: v })}
              />
            </div>
          )}

          {/* Browser Desktop Notifications */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BellRing className="w-5 h-5 text-[var(--primary-dark)] shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-[var(--text)]">Browser Popup Notifications</p>
                    <Badge
                      variant={
                        browserPermission === 'granted'
                          ? 'success'
                          : browserPermission === 'denied'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {getPermissionStatusLabel(browserPermission as BrowserPermissionState)}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Smart AI Reminders: {settings.deadline_reminders ? 'Enabled' : 'Disabled'} · New Document Alerts:{' '}
                    {settings.new_doc_alerts ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {browserPermission !== 'granted' && (
                  <Button size="sm" variant="primary" onClick={requestBrowserNotifications}>
                    Enable Notifications
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={browserPermission !== 'granted'}
                  onClick={sendTestNotification}
                >
                  Test Notification
                </Button>
              </div>
            </div>

            {browserPermission === 'denied' && (
              <div className="rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3 py-2 text-xs text-[var(--warning)]">
                Notifications are blocked in your browser. Click the lock/tune icon next to the URL bar, set{' '}
                <strong>Notifications</strong> to <strong>Allow</strong>, and reload this page.
              </div>
            )}
          </div>
        </Card>

        {/* Active Alerts Feed */}
        <Card padding="lg" className="lg:col-span-5 space-y-4">
          <SectionHeader
            title="Active Workspace Alerts"
            description="High priority documents & pending deadline alerts."
          />

          {settings.quiet_hours && (
            <div className="rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3.5 py-2.5 text-xs text-[var(--warning)] flex items-center gap-2">
              <Moon className="w-4 h-4 shrink-0" />
              <span>Quiet Hours mode is currently ON.</span>
            </div>
          )}

          {settings.important_alerts && highDocs.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#E11D48]" />
                High Priority Documents
              </p>
              <div className="space-y-2">
                {highDocs.map((doc) => (
                  <Link
                    key={doc.id}
                    to={`/files/${doc.id}`}
                    className="block rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 hover:border-[var(--primary)] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text)] truncate">
                        {doc.title}
                      </span>
                      <PriorityBadge priority="IMPORTANT" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {settings.deadline_reminders && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-[var(--primary)]" />
                Upcoming Deadlines
              </p>
              {upcomingReminders.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No pending deadline reminders.</p>
              ) : (
                <div className="space-y-2">
                  {upcomingReminders.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text)] truncate">
                          {r.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {new Date(r.dueDate).toLocaleString()}
                        </p>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </MainLayout>
  );
}
