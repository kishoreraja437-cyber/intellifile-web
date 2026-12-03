import React, { useState } from 'react';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  Modal,
  PasswordInput,
  SectionHeader,
  TextInput,
} from '../../components/ui';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import { appLockStorage } from '../../utilities/appLock';

export function SecuritySettingsPage() {
  const { user, lockApp, syncLockState } = useAuthStore();
  const { showToast } = useToast();

  // App Lock state
  const [lockEnabled, setLockEnabled] = useState(() => appLockStorage.isEnabled());
  const [pinModalMode, setPinModalMode] = useState<'SETUP' | 'CHANGE' | null>(null);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Account Password Change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);

  const handleToggleLock = () => {
    if (lockEnabled) {
      appLockStorage.disable();
      setLockEnabled(false);
      syncLockState();
      showToast({ title: 'App Lock disabled', variant: 'info' });
    } else {
      setNewPin('');
      setConfirmPin('');
      setPinError('');
      setPinModalMode('SETUP');
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (!/^\d{4}$/.test(newPin)) {
      setPinError('PIN must be exactly 4 numeric digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('PINs do not match.');
      return;
    }

    if (pinModalMode === 'SETUP') {
      appLockStorage.enable(newPin);
      setLockEnabled(true);
      showToast({ title: '4-digit App Lock enabled', variant: 'success' });
    } else {
      appLockStorage.changePin(newPin);
      showToast({ title: 'App Lock PIN updated', variant: 'success' });
    }
    syncLockState();
    setPinModalMode(null);
  };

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
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setCurrentPassword('');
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
      pageTitle="Security & App Lock"
      pageSubtitle="Protect your browser workspace with a 4-digit PIN lock and manage your password"
      backTo={{ label: 'Back to Profile', to: '/profile' }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
        {/* App Lock Section */}
        <Card padding="lg" className="space-y-5">
          <SectionHeader
            title="Workspace App Lock"
            description="Require a 4-digit PIN when opening a protected session."
            action={
              <Badge variant={lockEnabled ? 'success' : 'neutral'}>
                {lockEnabled ? 'PIN Active' : 'Disabled'}
              </Badge>
            }
          />

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--container)]/80 text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">Enable 4-Digit App Lock</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Locks documents behind your 4-digit PIN.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={lockEnabled}
              onClick={handleToggleLock}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-150 cursor-pointer ${
                lockEnabled ? 'bg-[var(--primary)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-150 ${
                  lockEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              disabled={!lockEnabled}
              onClick={() => {
                setNewPin('');
                setConfirmPin('');
                setPinError('');
                setPinModalMode('CHANGE');
              }}
              leftIcon={<KeyRound className="w-4 h-4" />}
            >
              Change PIN
            </Button>
            {lockEnabled && (
              <Button variant="outline" onClick={lockApp} leftIcon={<Lock className="w-4 h-4" />}>
                Lock Workspace Now
              </Button>
            )}
          </div>
        </Card>

        {/* Change Account Password */}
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

            <PasswordInput
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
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

      {/* PIN Setup / Change Dialog */}
      <Modal
        open={pinModalMode !== null}
        onClose={() => setPinModalMode(null)}
        title={pinModalMode === 'SETUP' ? 'Set 4-Digit App Lock PIN' : 'Change App Lock PIN'}
        description="Choose a memorable 4-digit PIN code."
        size="sm"
      >
        <form onSubmit={handleSavePin} className="space-y-4">
          {pinError && (
            <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger)]">
              {pinError}
            </div>
          )}
          <TextInput
            label="4-Digit PIN"
            type="password"
            inputMode="numeric"
            maxLength={4}
            placeholder="••••"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            required
          />
          <TextInput
            label="Confirm 4-Digit PIN"
            type="password"
            inputMode="numeric"
            maxLength={4}
            placeholder="••••"
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setPinModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit">Save PIN</Button>
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
