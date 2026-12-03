import { APP_CONFIG } from '../utilities/constants';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
}

const SIZE_CLASSES = {
  sm: { icon: 'w-7 h-7', title: 'text-base' },
  md: { icon: 'w-8 h-8', title: 'text-lg' },
  lg: { icon: 'w-10 h-10', title: 'text-xl' },
} as const;

/**
 * IntelliFile brand lockup using the official Android mainlogo mark and Dusky Aqua wordmark.
 */
export function BrandLogo({ compact = false, size = 'md', subtitle }: BrandLogoProps) {
  const scale = SIZE_CLASSES[size];

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="shrink-0 rounded-xl bg-[var(--container)]/60 border border-[var(--border)] p-1 flex items-center justify-center">
        <img src="/assets/mainlogo.png" alt={APP_CONFIG.appName} className={`${scale.icon} object-contain`} />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className={`${scale.title} font-bold tracking-tight text-[var(--text)] truncate`}>
            Intelli<span className="text-[var(--primary)]">File</span>
          </div>
          {subtitle && (
            <div className="text-[11px] font-medium text-[var(--text-muted)] truncate">{subtitle}</div>
          )}
        </div>
      )}
    </div>
  );
}
