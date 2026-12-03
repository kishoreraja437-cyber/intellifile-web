import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui';
import { ROUTES } from '../../utilities/navigation';

const ONBOARDING_POINTS = [
  'Organize PDFs, Word docs, and presentations by High, Medium, or Low priority.',
  'Generate 6-section AI summaries and ask document Q&A with saved chat threads.',
  'Reclaim storage with Duplicate File Detective and in-browser ZIP Extractor.',
] as const;

export function WelcomePage() {
  return (
    <AuthLayout
      title="Welcome to IntelliFile"
      subtitle="Smart document organization, AI insights, and storage hygiene in one calm workspace."
    >
      <div className="space-y-6">
        <div className="space-y-3">
          {ONBOARDING_POINTS.map((point) => (
            <div key={point} className="flex items-start gap-2.5 text-sm text-[var(--text)]">
              <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
              <span className="leading-relaxed text-[var(--text-muted)]">{point}</span>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <div className="w-8 h-8 rounded-lg bg-[var(--container)] text-[var(--primary-dark)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <span>Synced with your existing IntelliFile PHP & MySQL document database.</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link to={ROUTES.LOGIN}>
            <Button fullWidth rightIcon={<ArrowRight className="w-4 h-4" />}>
              Sign In
            </Button>
          </Link>
          <Link to={ROUTES.SIGNUP}>
            <Button variant="secondary" fullWidth>
              Create Account
            </Button>
          </Link>
        </div>

        <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--primary)]" />
            Protected by App Lock PIN support
          </span>
          <Link to={ROUTES.DESIGN_SYSTEM} className="font-semibold text-[var(--primary-dark)] hover:underline">
            UI Showcase
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
