import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button, PasswordInput, TextInput } from '../../components/ui';
import { authService } from '../../services/authService';
import { useToast } from '../../store/ToastContext';
import { ROUTES } from '../../utilities/navigation';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation password do not match.');
      return;
    }

    setLoading(true);
    try {
      const msg = await authService.forgotPassword(cleanEmail, newPassword, confirmPassword);
      setSuccessMsg(msg);
      showToast({
        title: 'Password updated',
        description: msg,
        variant: 'success',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Enter your registered account email and choose a strong new password."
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

        {successMsg && (
          <div
            role="status"
            className="rounded-xl border border-[var(--success-border)] bg-[var(--success-bg)] px-3.5 py-3 text-xs font-medium text-[var(--success)] space-y-2"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <Link to={ROUTES.LOGIN} className="inline-block font-bold underline">
              Proceed to Sign In →
            </Link>
          </div>
        )}

        <TextInput
          label="Registered Email"
          type="email"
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
          label="New Password (min 8 chars)"
          placeholder="Enter new password"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (error) setError('');
          }}
          required
        />

        <PasswordInput
          label="Confirm New Password"
          placeholder="Re-enter new password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (error) setError('');
          }}
          required
        />

        <Button
          type="submit"
          fullWidth
          loading={loading}
          leftIcon={<KeyRound className="w-4 h-4" />}
        >
          {loading ? 'Updating Password...' : 'Update Password'}
        </Button>

        <p className="text-center text-xs text-[var(--text-muted)] pt-1">
          Remembered your password?{' '}
          <Link to={ROUTES.LOGIN} className="font-semibold text-[var(--primary-dark)] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
