import { apiClient } from './apiClient';
import type {
  AiConversationDto,
  AiMessageDto,
  DocumentDto,
  DocumentInsightDto,
  PriorityKey,
} from '../types';
import { resolveBackendMediaUrl } from '../utilities/mediaUrl';

export const aiService = {
  async sendChat(payload: {
    prompt: string;
    conversation_id?: number;
    category?: string;
  }): Promise<{
    conversation_id: number;
    conversation_title: string;
    category: string;
    message: AiMessageDto;
  }> {
    const { data } = await apiClient.post<{
      success: boolean;
      message?: string | AiMessageDto;
      conversation_id?: number;
      conversation_title?: string;
      category?: string;
    }>('/ai/chat.php', payload, { timeout: 60000 });

    if (!data.success || !data.message || typeof data.message === 'string') {
      throw new Error(
        typeof data.message === 'string' ? data.message : 'AI assistant failed to respond'
      );
    }

    const msg = data.message;
    return {
      conversation_id: data.conversation_id ?? 0,
      conversation_title: data.conversation_title ?? 'Conversation',
      category: data.category ?? 'GENERAL',
      message: {
        ...msg,
        files: (msg.files ?? []).map((f) => ({
          ...f,
          file_url: resolveBackendMediaUrl(f.file_url),
        })),
      },
    };
  },

  async getHistory(search?: string, category = 'ALL'): Promise<AiConversationDto[]> {
    const { data } = await apiClient.get<{
      success: boolean;
      history?: AiConversationDto[];
      message?: string;
    }>('/ai/history.php', { params: { search, category } });

    if (!data.success) {
      throw new Error(data.message || 'Failed to load chat history');
    }
    return data.history ?? [];
  },

  async getMessages(conversationId: number): Promise<{
    conversation: AiConversationDto;
    messages: AiMessageDto[];
  }> {
    const { data } = await apiClient.get<{
      success: boolean;
      conversation?: AiConversationDto;
      messages?: AiMessageDto[];
      message?: string;
    }>('/ai/messages.php', { params: { conversation_id: conversationId } });

    if (!data.success || !data.conversation) {
      throw new Error(data.message || 'Failed to load messages');
    }

    return {
      conversation: data.conversation,
      messages: (data.messages ?? []).map((m) => ({
        ...m,
        files: (m.files ?? []).map((f) => ({
          ...f,
          file_url: resolveBackendMediaUrl(f.file_url),
        })),
      })),
    };
  },

  async clearHistory(conversationId?: number): Promise<void> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>(
      '/ai/clear_history.php',
      conversationId ? { conversation_id: conversationId } : {}
    );
    if (!data.success) {
      throw new Error(data.message || 'Failed to clear history');
    }
  },

  async searchDocuments(query: string): Promise<DocumentDto[]> {
    const { data } = await apiClient.get<{
      success: boolean;
      documents?: DocumentDto[];
      message?: string;
    }>('/ai/search.php', { params: { query } });

    if (!data.success) {
      throw new Error(data.message || 'Search failed');
    }

    return (data.documents ?? []).map((d) => ({
      ...d,
      file_url: resolveBackendMediaUrl(d.file_url),
    }));
  },

  async summarizeDocument(documentId: number, retry = false): Promise<DocumentInsightDto> {
    const { data } = await apiClient.post<{ success: boolean; message?: string } & DocumentInsightDto>(
      '/ai/summarize.php',
      { document_id: documentId, retry },
      { timeout: 60000 }
    );
    if (!data.success) {
      throw new Error(data.message || 'Summarization failed');
    }
    return data;
  },

  async predictPriority(
    title: string,
    content_text: string
  ): Promise<{ category: string; priority: PriorityKey; confidence: number }> {
    const { data } = await apiClient.post<{
      success: boolean;
      category?: string;
      priority?: PriorityKey;
      confidence?: number;
      message?: string;
    }>('/ai/predict.php', { title, content_text });

    if (!data.success) {
      throw new Error(data.message || 'Prediction failed');
    }
    return {
      category: data.category || 'General',
      priority: data.priority || 'NORMAL',
      confidence: data.confidence ?? 0.85,
    };
  },
};
