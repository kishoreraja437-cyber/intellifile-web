export type PriorityKey = 'IMPORTANT' | 'NORMAL' | 'LOW';
export type ThemeMode = 'LIGHT' | 'DARK' | 'SYSTEM';
export type UserRole = 'USER';

export interface UserDto {
  id: number;
  full_name: string;
  email: string;
  role?: UserRole;
  profile_image: string | null;
  profile_image_path?: string | null;
  created_at?: string;
}

export interface UserSettingsDto {
  user_id?: number;
  theme_mode: ThemeMode;
  important_alerts: boolean;
  deadline_reminders: boolean;
  new_doc_alerts: boolean;
  quiet_hours: boolean;
}

export interface DocumentInsightDto {
  status?: string;
  overview?: string;
  document_overview?: string;
  main_topics?: string[];
  key_points?: string[];
  important_terms?: string[];
  important_insights?: string[];
  important_details?: string[];
  conclusion?: string;
  source?: string;
}

export interface DocumentDto {
  id: number;
  user_id?: number;
  title: string;
  format: string;
  file_size?: string;
  size?: string;
  file_path?: string | null;
  file_url?: string | null;
  category: string;
  location: string;
  priority: PriorityKey | null;
  is_bookmarked: boolean;
  is_saved: boolean;
  total_pages: number;
  content_text?: string;
  has_text?: boolean;
  content_text_length?: number;
  insight_status?: string;
  document_overview?: string;
  insight_overview?: string;
  insight_topics?: string[];
  insight_key_points?: string[];
  insight_terms?: string[];
  insight_insights?: string[];
  insight_details?: string[];
  insight_conclusion?: string;
  insight_error?: string | null;
  dateText?: string;
  created_at?: string;
  last_accessed?: string;
}

export interface DocumentDetailDto {
  id: number;
  fileName: string;
  fileSize: string;
  fileType: string;
  format: string;
  fileUrl: string | null;
  createdDate: string;
  modifiedDate: string;
  category: string;
  location: string;
  priority: PriorityKey | null;
  isBookmarked: boolean;
  isSaved: boolean;
  totalPages: number;
  hasContentText: boolean;
  contentText: string;
}

export interface PriorityMetricDto {
  title: string;
  count: number;
  percentage: number;
  count_text: string;
}

export interface DocumentStatisticsDto {
  total_files: number;
  saved_files: number;
  priority_summary: {
    important: PriorityMetricDto;
    normal: PriorityMetricDto;
    low: PriorityMetricDto;
  };
  formats: Record<string, number>;
}

export interface AiRelatedFileDto {
  id: number;
  title: string;
  format?: string;
  size?: string;
  priority?: PriorityKey | null;
  file_url?: string | null;
  snippet?: string;
  source?: string;
  page?: number | null;
  paragraph_num?: number | null;
  line_start?: number | null;
  line_end?: number | null;
  section_heading?: string | null;
  sheet_name?: string | null;
}

export interface AiConversationDto {
  id: number;
  title: string;
  snippet: string;
  dateText: string;
  timeText: string;
  category: 'ALL' | 'ANALYSIS' | 'SEARCH' | 'GENERAL';
  created_at?: string;
}

export interface AiMessageDto {
  id: number;
  sender: 'USER' | 'AI';
  text: string;
  time?: string;
  created_at?: string;
  files?: AiRelatedFileDto[];
}

export interface ShareResultDto {
  id: number;
  document_id: number;
  document_title: string;
  recipient_name: string;
  recipient_email: string;
  permission: 'View Only' | 'Can Edit' | 'Full Access';
  share_token: string;
  share_url: string;
}

export interface ReminderItemDto {
  id: string;
  title: string;
  note: string;
  dueDate: string; // YYYY-MM-DDTHH:mm
  priority: PriorityKey;
  completed: boolean;
  documentId?: number;
  documentTitle?: string;
  source: 'MANUAL' | 'AI_DETECTED';
  createdAt: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}
