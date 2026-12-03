import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Camera,
  ChevronRight,
  Edit3,
  HardDrive,
  HelpCircle,
  Info,
  LogOut,
  Palette,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { Badge, Button, Card, ConfirmDialog, Modal, TextInput } from '../../components/ui';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import { appLockStorage } from '../../utilities/appLock';
import { formatRelativeDate } from '../../utilities/fileFormatting';
import { ROUTES } from '../../utilities/navigation';

const SETTINGS_TILES = [
  {
    title: 'Notifications',
    desc: 'Priority alerts & quiet hours',
    path: ROUTES.SETTINGS_NOTIFICATIONS,
    icon: Bell,
  },
  {
    title: 'Appearance & Theme',
    desc: 'Light & Dark Dusky Aqua',
    path: ROUTES.SETTINGS_THEME,
    icon: Palette,
  },
  {
    title: 'Security & App Lock',
    desc: 'PIN lock & password updates',
    path: ROUTES.SETTINGS_SECURITY,
    icon: ShieldCheck,
  },
  {
    title: 'Storage Analytics',
    desc: 'Document & format footprint',
    path: ROUTES.SETTINGS_STORAGE,
    icon: HardDrive,
  },
  {
    title: 'Help & Support',
    desc: 'Contact support & feedback',
    path: ROUTES.SUPPORT,
    icon: HelpCircle,
  },
  {
    title: 'About IntelliFile',
    desc: 'Platform & version info',
    path: ROUTES.ABOUT,
    icon: Info,
  },
] as const;

/**
 * Single-screen Profile & Settings overview with prominent Logout access,
 * profile photo upload/removal, and inline edit dialog.
 */
export function ProfilePage() {
  const { user, updateUser, clearSession } = useAuthStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [photoPreviewOpen, setPhotoPreviewOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');

  if (!user) return null;

  const openEditModal = () => {
    setFullName(user.full_name);
    setEmail(user.email);
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    setSavingProfile(true);
    try {
      const res = await authService.editProfile({
        user_id: user.id,
        full_name: fullName.trim(),
        email: email.trim(),
      });
      updateUser(res.user);
      setEditOpen(false);
      showToast({ title: 'Profile updated', description: res.message, variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to save profile.',
        variant: 'danger',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoBusy(true);
    try {
      const updated = await authService.uploadProfilePhoto(file, user.id);
      updateUser(updated);
      showToast({ title: 'Profile photo updated', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Photo upload failed',
        description: err instanceof Error ? err.message : 'Choose a JPG, PNG, or WebP under 5 MB.',
        variant: 'danger',
      });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoBusy(true);
    try {
      await authService.removeProfilePhoto(user.id);
      updateUser({ ...user, profile_image: null, profile_image_path: null });
      showToast({ title: 'Profile photo removed', variant: 'info' });
    } catch (err) {
      showToast({
        title: 'Failed to remove photo',
        description: err instanceof Error ? err.message : 'Try again.',
        variant: 'danger',
      });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      // Clear local session regardless of server response
    }
    appLockStorage.lockNow();
    clearSession();
    setLoggingOut(false);
    setLogoutConfirmOpen(false);
    showToast({ title: 'Signed out', variant: 'info' });
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <MainLayout
      pageTitle="Profile & Settings"
      pageSubtitle="Manage your account details, preferences, security, and logout in one view"
    >
      <div className="space-y-5">
        {/* Compact Account Hero Card + Prominent Logout */}
        <Card padding="lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                {user.profile_image ? (
                  <button
                    type="button"
                    onClick={() => setPhotoPreviewOpen(true)}
                    title="View full photo"
                    className="block rounded-2xl overflow-hidden cursor-pointer focus:outline-none"
                  >
                    <img
                      src={user.profile_image}
                      alt={user.full_name}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[var(--border)]"
                    />
                  </button>
                ) : (
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[var(--container)] border border-[var(--border-strong)] text-[var(--primary-dark)] text-2xl font-bold flex items-center justify-center">
                    {user.full_name.charAt(0).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => fileInputRef.current?.click()}
                  title="Change profile photo"
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] shadow-sm flex items-center justify-center hover:bg-[var(--primary-dark)] transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoSelected}
                  className="hidden"
                />
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--text)] truncate">
                    {user.full_name}
                  </h2>
                  <Badge variant="aqua">Standard Account</Badge>
                </div>
                <p className="text-sm text-[var(--text-muted)] truncate">{user.email}</p>
                {user.created_at && (
                  <p className="text-xs text-[var(--text-subtle)]">
                    Member since {formatRelativeDate(user.created_at)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Edit3 className="w-4 h-4" />}
                onClick={openEditModal}
              >
                Edit Profile
              </Button>
              {user.profile_image && (
                <Button
                  variant="ghost"
                  size="sm"
                  loading={photoBusy}
                  leftIcon={<Trash2 className="w-4 h-4" />}
                  onClick={handleRemovePhoto}
                >
                  Remove Photo
                </Button>
              )}
              <Button
                variant="danger"
                size="sm"
                leftIcon={<LogOut className="w-4 h-4" />}
                onClick={() => setLogoutConfirmOpen(true)}
              >
                Logout
              </Button>
            </div>
          </div>
        </Card>

        {/* Compact Settings Grid - All Accessible Above Fold */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SETTINGS_TILES.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.path} to={item.path} className="block focus:outline-none">
                <Card
                  padding="md"
                  interactive
                  className="h-full flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[var(--container)]/75 border border-[var(--border)] text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text)] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">{item.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-subtle)] shrink-0" />
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Account Profile"
        description="Update your display name and email address."
        size="sm"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <TextInput
            label="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <TextInput
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingProfile}>
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>

      {/* Full-Size Photo Preview Modal */}
      {user.profile_image && (
        <Modal
          open={photoPreviewOpen}
          onClose={() => setPhotoPreviewOpen(false)}
          title={user.full_name}
          description="Profile Photo"
          size="sm"
        >
          <div className="flex justify-center">
            <img
              src={user.profile_image}
              alt={user.full_name}
              className="max-h-[60vh] rounded-2xl object-contain border border-[var(--border)]"
            />
          </div>
        </Modal>
      )}

      {/* Logout Confirmation Dialog */}
      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleLogout}
        title="Sign Out of IntelliFile?"
        message="You will be returned to the sign-in screen. Your documents remain safely saved."
        confirmLabel="Logout"
        danger
        loading={loggingOut}
      />
    </MainLayout>
  );
}
