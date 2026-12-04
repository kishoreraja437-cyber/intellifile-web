import React, { useState } from 'react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Button,
  Card,
  PasswordInput,
  SectionHeader,
  TextInput,
} from '../../components/ui';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';

export function SecuritySettingsPage() {
  const { user } = useAuthStore();
  const { showToast } = useToast();

  // Account Password Change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPwdError('');

    if (newPassword.length < 8) {
      setPwdError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirmation do not match.');
      return;
    }

    setPwdSaving(true);
    try {
      const msg = await authService.changePassword({
        user_id: user.id,
        email: user.email,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setNewPassword('');
      setConfirmPassword('');
      showToast({ title: 'Password updated', description: msg, variant: 'success' });
    } catch (err) {
      setPwdError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <MainLayout
      pageTitle="Security & Account Password"
      pageSubtitle="Manage your IntelliFile account password"
      backTo={{ label: 'Back to Profile', to: '/profile' }}
    >
      <div className="max-w-2xl">
        <Card padding="lg" className="space-y-4">
          <SectionHeader
            title="Account Password"
            description="Update your IntelliFile login password."
          />

          <form onSubmit={handlePasswordChange} className="space-y-3.5">
            {pwdError && (
              <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]">
                {pwdError}
              </div>
            )}

            <TextInput
              label="Email Address"
              type="email"
              value={user?.email ?? ''}
              readOnly
              disabled
            />
            <PasswordInput
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              helperText="Minimum 8 characters."
              required
            />
            <PasswordInput
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <Button type="submit" loading={pwdSaving}>
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </MainLayout>
  );
}
