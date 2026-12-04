import { useEffect, useRef } from 'react';
import { useAuthStore } from '../../store/AuthContext';
import { authService } from '../../services/authService';
import { reminderService, type DueReminderNotification } from '../../services/reminderService';
import {
  getBrowserNotificationPermission,
  registerNotificationServiceWorker,
  showBrowserNotification,
} from '../../utilities/webNotifications';

const POLL_INTERVAL_MS = 30000;

function isWithinQuietHours(now: Date = new Date()): boolean {
  const hour = now.getHours();
  return hour >= 22 || hour < 7;
}

function formatDueBody(item: DueReminderNotification): string {
  const docPart = item.document_title ? ` (${item.document_title})` : '';
  const dueDate = new Date(item.due_date);
  if (!Number.isNaN(dueDate.getTime())) {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    const sameDay = (a: Date, b: Date) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();

    if (sameDay(dueDate, tomorrow)) {
      return `Your ${item.title}${docPart} is due tomorrow. Please submit it on time.`;
    }
    if (sameDay(dueDate, today)) {
      return `Your ${item.title}${docPart} is due today (${dueDate.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}).`;
    }
    return `Reminder: ${item.title}${docPart} — due ${item.due_date}.`;
  }
  return `Reminder: ${item.title}${docPart} — due ${item.due_date}.`;
}

export const ReminderNotificationPoller = () => {
  const { user, token } = useAuthStore();
  const isCheckingRef = useRef(false);

  useEffect(() => {
    registerNotificationServiceWorker();
  }, []);

  useEffect(() => {
    if (!user?.id || !token) return;

    let cancelled = false;

    const checkDueReminders = async () => {
      if (cancelled || isCheckingRef.current) return;
      if (getBrowserNotificationPermission() !== 'granted') return;

      isCheckingRef.current = true;
      try {
        const settings = await authService.getSettings(user.id).catch(() => null);
        if (settings) {
          if (settings.deadline_reminders === false) return;
          if (settings.quiet_hours && isWithinQuietHours()) return;
        }

        const dueItems = await reminderService.fetchDueNotifications(user.id);
        for (const item of dueItems) {
          if (cancelled) break;
          const targetUrl = item.document_id
            ? `/files/${item.document_id}`
            : '/reminders';

          await showBrowserNotification({
            title: `IntelliFile – ${item.title}`,
            body: formatDueBody(item),
            tag: `intellifile-reminder-${item.notif_id}`,
            url: targetUrl,
            requireInteraction: item.priority === 'HIGH' || item.priority === 'IMPORTANT',
          });
        }
      } catch {
        // Silently ignore transient polling errors
      } finally {
        isCheckingRef.current = false;
      }
    };

    checkDueReminders();
    const intervalId = window.setInterval(checkDueReminders, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDueReminders();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user?.id, token]);

  return null;
};
