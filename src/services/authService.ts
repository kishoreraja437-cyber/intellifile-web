import { apiClient } from './apiClient';
import type { UserDto, UserSettingsDto } from '../types';
import { resolveBackendMediaUrl } from '../utilities/mediaUrl';

export interface AuthSessionResponse {
  success: boolean;
  message: string;
  token: string;
  user: UserDto;
}

function normalizeUser(raw: UserDto): UserDto {
  return {
    ...raw,
    role: raw.role ?? 'USER',
    profile_image: resolveBackendMediaUrl(raw.profile_image),
  };
}

export const authService = {
  async login(email: string, password: string): Promise<AuthSessionResponse> {
    const { data } = await apiClient.post<{
      success: boolean;
      message: string;
      token: string;
      user: UserDto;
    }>('/auth/login.php', { email, password });

    if (!data.success || !data.user || !data.token) {
      throw new Error(data.message || 'Login failed');
    }

    return {
      success: true,
      message: data.message,
      token: data.token,
      user: normalizeUser(data.user),
    };
  },

  async signup(full_name: string, email: string, password: string): Promise<AuthSessionResponse> {
    const { data } = await apiClient.post<{
      success: boolean;
      message: string;
      token: string;
      user: UserDto;
    }>('/auth/signup.php', { full_name, email, password });

    if (!data.success || !data.user || !data.token) {
      throw new Error(data.message || 'Account creation failed');
    }

    return {
      success: true,
      message: data.message,
      token: data.token,
      user: normalizeUser(data.user),
    };
  },

  async forgotPassword(
    email: string,
    new_password: string,
    confirm_password: string
  ): Promise<string> {
    const { data } = await apiClient.post<{ success: boolean; message: string }>(
      '/auth/forgotpassword.php',
      { email, new_password, confirm_password }
    );
    if (!data.success) {
      throw new Error(data.message || 'Password reset failed');
    }
    return data.message || 'Password updated successfully.';
  },

  async getProfile(userId?: number): Promise<UserDto> {
    const params = userId ? { user_id: userId } : undefined;
    const { data } = await apiClient.get<{
      success: boolean;
      message?: string;
      user?: UserDto;
    }>('/auth/profile.php', { params });

    if (!data.success || !data.user) {
      throw new Error(data.message || 'Unable to fetch user profile');
    }
    return normalizeUser(data.user);
  },

  async editProfile(payload: {
    user_id: number;
    full_name: string;
    email: string;
  }): Promise<{ message: string; user: UserDto }> {
    const { data } = await apiClient.post<{
      success: boolean;
      message: string;
      user: UserDto;
    }>('/auth/edit_profile.php', payload);

    if (!data.success || !data.user) {
      throw new Error(data.message || 'Failed to update profile');
    }

    return {
      message: data.message,
      user: normalizeUser(data.user),
    };
  },

  async uploadProfilePhoto(file: File, userId: number): Promise<UserDto> {
    const formData = new FormData();
    formData.append('user_id', String(userId));
    formData.append('profile_image', file);

    const { data } = await apiClient.post<{
      success: boolean;
      message?: string;
      user?: UserDto;
      profile_image?: string | null;
    }>('/auth/upload_profile.php', formData);

    if (!data.success) {
      throw new Error(data.message || 'Failed to upload profile photo');
    }

    if (data.user) {
      return normalizeUser(data.user);
    }

    return this.getProfile(userId);
  },

  async removeProfilePhoto(userId: number): Promise<void> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>(
      '/auth/remove_profile_photo.php',
      { user_id: userId }
    );
    if (!data.success) {
      throw new Error(data.message || 'Failed to remove profile photo');
    }
  },

  async changePassword(payload: {
    user_id: number;
    email: string;
    current_password?: string;
    new_password: string;
    confirm_password: string;
  }): Promise<string> {
    const { data } = await apiClient.post<{ success: boolean; message: string }>(
      '/auth/change_password.php',
      payload
    );
    if (!data.success) {
      throw new Error(data.message || 'Password change failed');
    }
    return data.message;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout.php');
  },

  async getSettings(userId?: number): Promise<UserSettingsDto> {
    const params = userId ? { user_id: userId } : undefined;
    const { data } = await apiClient.get<{
      success: boolean;
      message?: string;
      settings?: UserSettingsDto;
    }>('/auth/get_settings.php', { params });

    if (!data.success || !data.settings) {
      throw new Error(data.message || 'Failed to fetch settings');
    }
    return data.settings;
  },

  async updateSettings(
    payload: Partial<UserSettingsDto> & { user_id: number }
  ): Promise<UserSettingsDto> {
    const { data } = await apiClient.post<{
      success: boolean;
      message?: string;
      settings?: UserSettingsDto;
    }>('/auth/update_settings.php', payload);

    if (!data.success || !data.settings) {
      throw new Error(data.message || 'Failed to save settings');
    }
    return data.settings;
  },
};
