import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast, type ToastVariant } from '../../store/ToastContext';

const VARIANT_STYLES: Record<
  ToastVariant,
  { icon: typeof Info; accentClass: string; borderClass: string }
> = {
  info: {
    icon: Info,
    accentClass: 'text-[var(--primary-dark)] bg-[var(--container)]/70',
    borderClass: 'border-[var(--border)]',
  },
  success: {
    icon: CheckCircle2,
    accentClass: 'text-[var(--success)] bg-[var(--success-bg)]',
    borderClass: 'border-[var(--success-border)]',
  },
  warning: {
    icon: AlertTriangle,
    accentClass: 'text-[var(--warning)] bg-[var(--warning-bg)]',
    borderClass: 'border-[var(--warning-border)]',
  },
  danger: {
    icon: XCircle,
    accentClass: 'text-[var(--danger)] bg-[var(--danger-bg)]',
    borderClass: 'border-[var(--danger-border)]',
  },
};

/**
 * Floating notification stack anchored bottom-right on desktop and top-center on mobile.
 */
export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed z-50 top-4 right-4 left-4 sm:left-auto sm:top-auto sm:bottom-5 sm:right-5 sm:w-96 flex flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((toast) => {
        const config = VARIANT_STYLES[toast.variant];
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-toast-enter flex items-start gap-3 rounded-xl border ${config.borderClass} bg-[var(--surface)] p-3.5 shadow-[var(--shadow-md)]`}
          >
            <div className={`shrink-0 rounded-lg p-1.5 ${config.accentClass}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--text)] leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[var(--text-muted)] leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--container)]/60 hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
