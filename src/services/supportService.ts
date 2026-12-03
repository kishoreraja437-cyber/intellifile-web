import { apiClient } from './apiClient';

export const supportService = {
  async submitContact(payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<{ message: string; ticketId?: number }> {
    const { data } = await apiClient.post<{
      success: boolean;
      message?: string;
      ticket?: { id: number };
    }>('/support/contact.php', payload);

    if (!data.success) {
      throw new Error(data.message || 'Failed to submit support message');
    }
    return {
      message: data.message || 'Your message has been submitted to support.',
      ticketId: data.ticket?.id,
    };
  },

  async submitFeedback(payload: {
    rating: number;
    category: 'BUG' | 'IDEA' | 'EXPERIENCE';
    feedback_text: string;
    email?: string;
  }): Promise<string> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>(
      '/support/feedback.php',
      payload
    );

    if (!data.success) {
      throw new Error(data.message || 'Failed to submit feedback');
    }
    return data.message || 'Thank you! Your feedback has been received.';
  },
};
