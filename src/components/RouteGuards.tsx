import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { AppLockOverlay } from './security/AppLockOverlay';
import { ReminderNotificationPoller } from './notifications/ReminderNotificationPoller';
import { useAuthStore } from '../store/AuthContext';
import type { UserRole } from '../types';
import { ROUTES } from '../utilities/navigation';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
}

/**
 * Guards authenticated routes: hydrates session on reload, enforces allowed user roles,
 * redirects guests to /login, and presents AppLockOverlay if 4-digit PIN lock is active.
 */
export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, token, isHydrating, isAppLocked } = useAuthStore();
  const location = useLocation();

  if (isHydrating) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center gap-4 p-6">
        <BrandLogo size="lg" subtitle="Restoring workspace..." />
        <div className="w-44 h-1.5 rounded-full bg-[var(--container)] overflow-hidden">
          <div className="h-full w-1/2 bg-[var(--primary)] animate-pulse rounded-full" />
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location.pathname }} replace />;
  }

  const effectiveRole: UserRole = user.role ?? 'USER';
  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  if (isAppLocked) {
    return <AppLockOverlay />;
  }

  return (
    <>
      <ReminderNotificationPoller />
      <Outlet />
    </>
  );
}

/**
 * Redirects already signed-in users away from public auth screens to the Home dashboard.
 */
export function PublicOnlyRoute() {
  const { user, token, isHydrating } = useAuthStore();

  if (isHydrating) {
    return null;
  }

  if (token && user) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return (
    <>
      <ReminderNotificationPoller />
      <Outlet />
    </>
  );
}
