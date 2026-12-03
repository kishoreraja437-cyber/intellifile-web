import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from '../components/RouteGuards';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { AiAssistantPage } from '../pages/ai/AiAssistantPage';
import { AiChatHistoryPage } from '../pages/ai/AiChatHistoryPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { SignUpPage } from '../pages/auth/SignUpPage';
import { WelcomePage } from '../pages/auth/WelcomePage';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { NotificationsSettingsPage } from '../pages/settings/NotificationsSettingsPage';
import { SecuritySettingsPage } from '../pages/settings/SecuritySettingsPage';
import { StorageAnalyticsPage } from '../pages/settings/StorageAnalyticsPage';
import { ThemeSettingsPage } from '../pages/settings/ThemeSettingsPage';
import {
  AboutPage,
  ContactSupportPage,
  FeedbackPage,
  SupportPage,
} from '../pages/support/SupportPages';
import { DuplicateFilesPage } from '../pages/tools/DuplicateFilesPage';
import { RemindersPage } from '../pages/tools/RemindersPage';
import { ZipExtractorPage } from '../pages/tools/ZipExtractorPage';
import { DocumentViewerPage } from '../pages/workspace/DocumentViewerPage';
import { FileDetailsPage } from '../pages/workspace/FileDetailsPage';
import { HomePage } from '../pages/workspace/HomePage';
import { MyFilesPage } from '../pages/workspace/MyFilesPage';
import { RecentFilesPage } from '../pages/workspace/RecentFilesPage';
import { SavedPage } from '../pages/workspace/SavedPage';
import { ROUTES } from '../utilities/navigation';

/**
 * Application routes connecting public authentication pages, protected document workspace,
 * smart productivity tools, and the Design System reference.
 */
export function AppRoutes() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}
