import { useEffect, useState } from 'react';
import { Delete, Lock, LogOut } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { Button } from '../ui';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/AuthContext';
import { appLockStorage } from '../../utilities/appLock';

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'DEL'] as const;

/**
 * Full-screen 4-digit PIN lock overlay guarding authenticated workspace routes when App Lock is ON.
 */
export function AppLockOverlay() {
  const { user, unlockApp, clearSession } = useAuthStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = (digit: string) => {
    setError('');
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      const next = prev + digit;
      if (next.length === 4) {
        const ok = unlockApp(next);
        if (!ok) {
          setError('Incorrect 4-digit PIN. Please try again.');
          window.setTimeout(() => setPin(''), 180);
        }
      }
      return next;
    });
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignOutReset = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors during emergency lock sign-out
    }
    appLockStorage.clearAll();
    clearSession();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg)] flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-[var(--shadow-lg)] text-center space-y-6">
        <div className="flex justify-center">
          <BrandLogo subtitle="Security Lock Active" />
        </div>

        <div className="space-y-1.5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--container)]/80 text-[var(--primary-dark)] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-[var(--text)]">Enter App Lock PIN</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {user?.email ? `Locked session for ${user.email}` : 'Enter your 4-digit security PIN'}
          </p>
        </div>

        {/* 4 PIN dots */}
        <div className="flex items-center justify-center gap-4 py-1" aria-label="PIN entry dots">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                idx < pin.length
                  ? 'bg-[var(--primary)] border-[var(--primary)] scale-110'
                  : 'border-[var(--border-strong)] bg-transparent'
              }`}
            />
          ))}
        </div>

        {error && <p className="text-xs font-medium text-[var(--danger)]">{error}</p>}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto">
          {KEYPAD_KEYS.map((key, idx) => {
            if (key === '') {
              return <div key={idx} />;
            }
            if (key === 'DEL') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="h-14 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleDigit(key)}
                className="h-14 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--text)] hover:bg-[var(--container)]/60 hover:border-[var(--primary)] transition-colors cursor-pointer"
              >
                {key}
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-[var(--border)]">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOutReset}
            leftIcon={<LogOut className="w-4 h-4" />}
          >
            Forgot PIN? Sign out & clear lock
          </Button>
        </div>
      </div>
    </div>
  );
}
