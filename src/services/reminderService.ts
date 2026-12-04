import { apiClient } from './apiClient';

export type ReminderSource = 'AI_DETECTED' | 'MANUAL';
export type ReminderPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type ReminderStatus = 'ACTIVE' | 'COMPLETED';

export interface ReminderRecord {
  id: number;
  user_id: number;
  document_id?: number | null;
  document_name?: string | null;
  title: string;
  due_date: string;
  priority: ReminderPriority;
  source: ReminderSource;
  status: ReminderStatus;
  created_at?: string;
  updated_at?: string;
  scheduled_times?: string[];
}

export interface DueReminderNotification {
  notif_id: number;
  reminder_id: number;
  document_id?: number | null;
  document_title?: string | null;
  title: string;
  note?: string;
  due_date: string;
  priority: ReminderPriority | 'IMPORTANT' | 'NORMAL';
  source: ReminderSource;
}

export interface CreateReminderPayload {
  user_id: number;
  title: string;
  due_date: string;
  priority?: ReminderPriority;
  source?: ReminderSource;
  document_id?: number | null;
  document_name?: string | null;
}

export interface UpdateReminderPayload {
  id: number;
  user_id: number;
  title?: string;
  due_date?: string;
  priority?: ReminderPriority;
  source?: ReminderSource;
  status?: ReminderStatus;
  document_id?: number | null;
  document_name?: string | null;
}

export const reminderService = {
  async listReminders(userId: number): Promise<ReminderRecord[]> {
    const res = await apiClient.get<{ success: boolean; reminders?: ReminderRecord[] }>(
      `/reminders/list.php?user_id=${encodeURIComponent(userId)}`
    );
    return Array.isArray(res.data?.reminders) ? res.data.reminders : [];
  },

  async createReminder(payload: CreateReminderPayload): Promise<ReminderRecord> {
    const res = await apiClient.post<{ success: boolean; reminder: ReminderRecord }>(
      '/reminders/create.php',
      payload
    );
    return res.data.reminder;
  },

  async updateReminder(payload: UpdateReminderPayload): Promise<ReminderRecord> {
    const res = await apiClient.post<{ success: boolean; reminder: ReminderRecord }>(
      '/reminders/update.php',
      payload
    );
    return res.data.reminder;
  },

  async deleteReminder(id: number, userId: number): Promise<void> {
    await apiClient.post('/reminders/delete.php', { id, user_id: userId });
  },

  async fetchDueNotifications(userId: number): Promise<DueReminderNotification[]> {
    const res = await apiClient.get<{
      success: boolean;
      notifications?: DueReminderNotification[];
    }>(`/reminders/due.php?user_id=${encodeURIComponent(userId)}`);
    return Array.isArray(res.data?.notifications) ? res.data.notifications : [];
  },
};
