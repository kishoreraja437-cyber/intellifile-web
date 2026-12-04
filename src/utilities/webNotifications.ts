export type BrowserPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export type BrowserPermissionLabel = 'Enabled' | 'Blocked' | 'Not Enabled' | 'Unsupported';

export interface ShowBrowserNotificationOptions {
  title: string;
  body: string;
  tag?: string;
  url?: string;
  requireInteraction?: boolean;
}

const NOTIFIED_DOCS_STORAGE_KEY = 'intellifile_notified_new_docs';

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function getBrowserNotificationPermission(): BrowserPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export function getPermissionStatusLabel(
  permission: BrowserPermissionState = getBrowserNotificationPermission()
): BrowserPermissionLabel {
  switch (permission) {
    case 'granted':
      return 'Enabled';
    case 'denied':
      return 'Blocked';
    case 'default':
      return 'Not Enabled';
    default:
      return 'Unsupported';
  }
}

export async function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg)
      .catch(() => null);
  }
  return swRegistrationPromise;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserPermissionState> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  const result = await Notification.requestPermission();
  if (result === 'granted') {
    await registerNotificationServiceWorker();
  }
  return result;
}

export async function showBrowserNotification({
  title,
  body,
  tag,
  url = '/reminders',
  requireInteraction = false,
}: ShowBrowserNotificationOptions): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions = {
    body,
    icon: '/assets/mainlogo.png',
    badge: '/assets/mainlogo.png',
    tag,
    requireInteraction,
    data: { url },
  };

  try {
    const registration = await registerNotificationServiceWorker();
    if (registration && typeof registration.showNotification === 'function') {
      await registration.showNotification(title, options);
      return true;
    }
  } catch {
    // Fallback to window.Notification below
  }

  try {
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      if (url) {
        window.location.assign(url);
      }
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function notifyNewDocumentAdded(
  documentName: string,
  documentId?: string | number | null
): Promise<boolean> {
  const safeName = documentName.trim() || 'Document';
  const dedupeKey = documentId ? `doc-${documentId}` : `name-${safeName}`;

  try {
    const raw = localStorage.getItem(NOTIFIED_DOCS_STORAGE_KEY);
    const seen: string[] = raw ? JSON.parse(raw) : [];
    if (seen.includes(dedupeKey)) {
      return false;
    }
    const next = [...seen.slice(-99), dedupeKey];
    localStorage.setItem(NOTIFIED_DOCS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  const targetUrl = documentId
    ? `/intellispace/insights/${documentId}`
    : '/intellispace';

  return showBrowserNotification({
    title: 'IntelliFile – New Document Added',
    body: `Your new document ${safeName} has been successfully uploaded to IntelliSpace.`,
    tag: `intellifile-new-doc-${dedupeKey}`,
    url: targetUrl,
  });
}
