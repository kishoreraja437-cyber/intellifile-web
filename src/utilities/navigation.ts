import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  Bookmark,
  Clock,
  CopyCheck,
  Database,
  FileArchive,
  FolderKanban,
  HardDrive,
  HelpCircle,
  Home,
  Palette,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  path: string;
  icon: LucideIcon;
}

export const ROUTES = {
  ROOT: '/',
  WELCOME: '/welcome',
  LOGIN: '/login',
  SIGNUP: '/signup',
  FORGOT_PASSWORD: '/forgot-password',
  HOME: '/home',
  RECENT: '/recent',
  AI: '/ai',
  AI_HISTORY: '/ai/history',
  FILES: '/files',
  INTELLISPACE: '/intellispace',
  INTELLISPACE_INSIGHTS: '/intellispace/insights/:id',
  FILE_DETAILS: '/files/:id',
  VIEWER: '/viewer/:id',
  SAVED: '/saved',
  REMINDERS: '/reminders',
  DUPLICATES: '/duplicates',
  EXTRACTOR: '/extractor',
  PROFILE: '/profile',
  SETTINGS_NOTIFICATIONS: '/settings/notifications',
  SETTINGS_THEME: '/settings/theme',
  SETTINGS_SECURITY: '/settings/security',
  SETTINGS_STORAGE: '/settings/storage',
  ABOUT: '/about',
  SUPPORT: '/support',
  SUPPORT_CONTACT: '/support/contact',
  SUPPORT_FEEDBACK: '/support/feedback',
  DESIGN_SYSTEM: '/design-system',
} as const;

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', shortLabel: 'Home', path: ROUTES.HOME, icon: Home },
  { id: 'ai', label: 'AI Assistant', shortLabel: 'AI', path: ROUTES.AI, icon: Sparkles },
  { id: 'files', label: 'My Files', shortLabel: 'Files', path: ROUTES.FILES, icon: FolderKanban },
  { id: 'saved', label: 'Saved', shortLabel: 'Saved', path: ROUTES.SAVED, icon: Bookmark },
  { id: 'profile', label: 'Profile', shortLabel: 'Profile', path: ROUTES.PROFILE, icon: User },
];

export const TOOL_NAV_ITEMS: NavItem[] = [
  { id: 'intellispace', label: 'IntelliSpace Vault', path: ROUTES.INTELLISPACE, icon: Database },
  { id: 'recent', label: 'Recent Files', path: ROUTES.RECENT, icon: Clock },
  { id: 'reminders', label: 'Smart Reminders', path: ROUTES.REMINDERS, icon: Bell },
  { id: 'duplicates', label: 'Duplicate Detective', path: ROUTES.DUPLICATES, icon: CopyCheck },
  { id: 'extractor', label: 'ZIP Extractor', path: ROUTES.EXTRACTOR, icon: FileArchive },
  { id: 'storage', label: 'Storage Analytics', path: ROUTES.SETTINGS_STORAGE, icon: HardDrive },
];

export const SYSTEM_NAV_ITEMS: NavItem[] = [
  { id: 'security', label: 'Security & App Lock', path: ROUTES.SETTINGS_SECURITY, icon: ShieldCheck },
  { id: 'support', label: 'Help & Support', path: ROUTES.SUPPORT, icon: HelpCircle },
  { id: 'design-system', label: 'Design System', path: ROUTES.DESIGN_SYSTEM, icon: Palette },
];
