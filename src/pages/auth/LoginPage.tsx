import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button, PasswordInput, TextInput } from '../../components/ui';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/AuthContext';
import { useThemeStore } from '../../store/ThemeContext';
import { useToast } from '../../store/ToastContext';
import { ROUTES } from '../../utilities/navigation';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { setSession } = useAuthStore();
  const { setTheme } = useThemeStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: string } | null)?.from || ROUTES.HOME;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Email and password are required.');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.login(cleanEmail, password);
      setSession(result.user, result.token);

      try {
        const settings = await authService.getSettings(result.user.id);
        if (settings.theme_mode === 'DARK' || settings.theme_mode === 'LIGHT') {
          setTheme(settings.theme_mode);
        } else if (settings.theme_mode === 'SYSTEM') {
          const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
          setTheme(prefersDark ? 'DARK' : 'LIGHT');
        }
      } catch {
        // Non-blocking settings hydration
      }

      showToast({
        title: `Welcome back, ${result.user.full_name}`,
        variant: 'success',
      });
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to IntelliFile"
      subtitle="Use your existing IntelliFile Android or Web account credentials."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        <TextInput
          label="Email Address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError('');
          }}
          leftIcon={<Mail className="w-4 h-4" />}
          required
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (error) setError('');
          }}
          required
        />

        <div className="flex items-center justify-between text-xs">
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="font-semibold text-[var(--primary-dark)] hover:underline"
          >
            Forgot password?
          </Link>
          <Link to={ROUTES.WELCOME} className="text-[var(--text-muted)] hover:text-[var(--text)]">
            Back to overview
          </Link>
        </div>

        <Button
          type="submit"
          fullWidth
          loading={loading}
          leftIcon={<LogIn className="w-4 h-4" />}
        >
          {loading ? 'Signing In...' : 'Sign In'}
        </Button>

        <p className="text-center text-xs text-[var(--text-muted)] pt-1">
          Don&apos;t have an account?{' '}
          <Link to={ROUTES.SIGNUP} className="font-semibold text-[var(--primary-dark)] hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
