import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { ProtectedRoute, PublicOnlyRoute } from '../components/RouteGuards';
import { ROUTES } from '../utilities/navigation';

const WelcomePage = lazy(() =>
  import('../pages/auth/WelcomePage').then((m) => ({ default: m.WelcomePage }))
);
const LoginPage = lazy(() =>
  import('../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const SignUpPage = lazy(() =>
  import('../pages/auth/SignUpPage').then((m) => ({ default: m.SignUpPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('../pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);

const HomePage = lazy(() =>
  import('../pages/workspace/HomePage').then((m) => ({ default: m.HomePage }))
);
const RecentFilesPage = lazy(() =>
  import('../pages/workspace/RecentFilesPage').then((m) => ({ default: m.RecentFilesPage }))
);
const MyFilesPage = lazy(() =>
  import('../pages/workspace/MyFilesPage').then((m) => ({ default: m.MyFilesPage }))
);
const IntelliSpacePage = lazy(() =>
  import('../pages/workspace/IntelliSpacePage').then((m) => ({ default: m.IntelliSpacePage }))
);
const AiInsightsPage = lazy(() =>
  import('../pages/workspace/AiInsightsPage').then((m) => ({ default: m.AiInsightsPage }))
);
const FileDetailsPage = lazy(() =>
  import('../pages/workspace/FileDetailsPage').then((m) => ({ default: m.FileDetailsPage }))
);
const DocumentViewerPage = lazy(() =>
  import('../pages/workspace/DocumentViewerPage').then((m) => ({ default: m.DocumentViewerPage }))
);
const SavedPage = lazy(() =>
  import('../pages/workspace/SavedPage').then((m) => ({ default: m.SavedPage }))
);

const AiAssistantPage = lazy(() =>
  import('../pages/ai/AiAssistantPage').then((m) => ({ default: m.AiAssistantPage }))
);
const AiChatHistoryPage = lazy(() =>
  import('../pages/ai/AiChatHistoryPage').then((m) => ({ default: m.AiChatHistoryPage }))
);

const RemindersPage = lazy(() =>
  import('../pages/tools/RemindersPage').then((m) => ({ default: m.RemindersPage }))
);
const DuplicateFilesPage = lazy(() =>
  import('../pages/tools/DuplicateFilesPage').then((m) => ({ default: m.DuplicateFilesPage }))
);
const ZipExtractorPage = lazy(() =>
  import('../pages/tools/ZipExtractorPage').then((m) => ({ default: m.ZipExtractorPage }))
);

const ProfilePage = lazy(() =>
  import('../pages/profile/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const NotificationsSettingsPage = lazy(() =>
  import('../pages/settings/NotificationsSettingsPage').then((m) => ({
    default: m.NotificationsSettingsPage,
  }))
);
const ThemeSettingsPage = lazy(() =>
  import('../pages/settings/ThemeSettingsPage').then((m) => ({ default: m.ThemeSettingsPage }))
);
const SecuritySettingsPage = lazy(() =>
  import('../pages/settings/SecuritySettingsPage').then((m) => ({ default: m.SecuritySettingsPage }))
);
const StorageAnalyticsPage = lazy(() =>
  import('../pages/settings/StorageAnalyticsPage').then((m) => ({ default: m.StorageAnalyticsPage }))
);

const SupportPage = lazy(() =>
  import('../pages/support/SupportPages').then((m) => ({ default: m.SupportPage }))
);
const ContactSupportPage = lazy(() =>
  import('../pages/support/SupportPages').then((m) => ({ default: m.ContactSupportPage }))
);
const FeedbackPage = lazy(() =>
  import('../pages/support/SupportPages').then((m) => ({ default: m.FeedbackPage }))
);
const AboutPage = lazy(() =>
  import('../pages/support/SupportPages').then((m) => ({ default: m.AboutPage }))
);
const DesignSystemPage = lazy(() =>
  import('../pages/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center gap-3 p-6">
      <BrandLogo size="md" subtitle="Loading module..." />
      <div className="w-36 h-1.5 rounded-full bg-[var(--container)] overflow-hidden">
        <div className="h-full w-1/2 bg-[var(--primary)] animate-pulse rounded-full" />
      </div>
    </div>
  );
}

/**
 * Route-split application router using React.lazy + Suspense across public,
 * protected workspace, smart tools, and Design System views.
 */
export function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path={ROUTES.ROOT} element={<Navigate to={ROUTES.HOME} replace />} />

          {/* Public & Guest-Only Auth Routes */}
          <Route element={<PublicOnlyRoute />}>
            <Route path={ROUTES.WELCOME} element={<WelcomePage />} />
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            <Route path={ROUTES.SIGNUP} element={<SignUpPage />} />
            <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
          </Route>

          {/* Protected Authenticated Workspace */}
          <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route path={ROUTES.RECENT} element={<RecentFilesPage />} />
            <Route path={ROUTES.AI} element={<AiAssistantPage />} />
            <Route path={ROUTES.AI_HISTORY} element={<AiChatHistoryPage />} />
            <Route path={ROUTES.FILES} element={<MyFilesPage />} />
            <Route path={ROUTES.INTELLISPACE} element={<IntelliSpacePage />} />
            <Route path={ROUTES.INTELLISPACE_INSIGHTS} element={<AiInsightsPage />} />
            <Route path={ROUTES.FILE_DETAILS} element={<FileDetailsPage />} />
            <Route path={ROUTES.VIEWER} element={<DocumentViewerPage />} />
            <Route path={ROUTES.SAVED} element={<SavedPage />} />
            <Route path={ROUTES.REMINDERS} element={<RemindersPage />} />
            <Route path={ROUTES.DUPLICATES} element={<DuplicateFilesPage />} />
            <Route path={ROUTES.EXTRACTOR} element={<ZipExtractorPage />} />
            <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
            <Route path={ROUTES.SETTINGS_NOTIFICATIONS} element={<NotificationsSettingsPage />} />
            <Route path={ROUTES.SETTINGS_THEME} element={<ThemeSettingsPage />} />
            <Route path={ROUTES.SETTINGS_SECURITY} element={<SecuritySettingsPage />} />
            <Route path={ROUTES.SETTINGS_STORAGE} element={<StorageAnalyticsPage />} />
            <Route path={ROUTES.ABOUT} element={<AboutPage />} />
            <Route path={ROUTES.SUPPORT} element={<SupportPage />} />
            <Route path={ROUTES.SUPPORT_CONTACT} element={<ContactSupportPage />} />
            <Route path={ROUTES.SUPPORT_FEEDBACK} element={<FeedbackPage />} />
          </Route>

          {/* UI Kit / Design System Showcase */}
          <Route path={ROUTES.DESIGN_SYSTEM} element={<DesignSystemPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
