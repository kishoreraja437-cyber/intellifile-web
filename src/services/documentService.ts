import { apiClient } from './apiClient';
import type {
  DocumentDetailDto,
  DocumentDto,
  DocumentInsightDto,
  DocumentStatisticsDto,
  PriorityKey,
  ShareResultDto,
} from '../types';
import { resolveBackendMediaUrl } from '../utilities/mediaUrl';

function normalizeDocument(doc: DocumentDto): DocumentDto {
  return {
    ...doc,
    file_url: resolveBackendMediaUrl(doc.file_url),
  };
}

export interface ListDocumentsParams {
  search?: string;
  priority?: 'ALL' | PriorityKey;
  format?: 'ALL' | 'PDF' | 'DOC' | 'PPT' | 'OTHER';
  category?: string;
  sort?: 'recent' | 'title' | 'size';
}

export const documentService = {
  async listDocuments(params: ListDocumentsParams = {}): Promise<DocumentDto[]> {
    const { data } = await apiClient.get<{
      success: boolean;
      documents?: DocumentDto[];
      message?: string;
    }>('/documents/list.php', { params });

    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch documents');
    }

    return (data.documents ?? []).map(normalizeDocument);
  },

  async getRecentDocuments(
    limit = 10,
    search?: string,
    format?: string
  ): Promise<DocumentDto[]> {
    const { data } = await apiClient.get<{
      success: boolean;
      recent_files?: DocumentDto[];
      message?: string;
    }>('/documents/recent.php', { params: { limit, search, format } });

    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch recent files');
    }

    return (data.recent_files ?? []).map(normalizeDocument);
  },

  async getSavedDocuments(search?: string, priority?: string): Promise<DocumentDto[]> {
    const { data } = await apiClient.get<{
      success: boolean;
      saved_documents?: DocumentDto[];
      message?: string;
    }>('/documents/saved.php', { params: { search, priority } });

    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch saved documents');
    }

    return (data.saved_documents ?? []).map(normalizeDocument);
  },

  async getStatistics(): Promise<DocumentStatisticsDto> {
    const { data } = await apiClient.get<{
      success: boolean;
      statistics?: DocumentStatisticsDto;
      message?: string;
    }>('/documents/statistics.php');

    if (!data.success || !data.statistics) {
      throw new Error(data.message || 'Failed to load document statistics');
    }
    return data.statistics;
  },

  async getDocumentDetail(id: number): Promise<DocumentDetailDto> {
    const { data } = await apiClient.get<{
      success: boolean;
      document?: DocumentDetailDto;
      message?: string;
    }>('/documents/detail.php', { params: { document_id: id } });

    if (!data.success || !data.document) {
      throw new Error(data.message || 'Document not found');
    }

    return {
      ...data.document,
      fileUrl: resolveBackendMediaUrl(data.document.fileUrl),
    };
  },

  async uploadDocument(payload: {
    file?: File;
    title?: string;
    category?: string;
    location?: string;
    priority?: PriorityKey | '';
    content_text?: string;
    user_id?: number;
    onProgress?: (percent: number) => void;
  }): Promise<DocumentDto> {
    const formData = new FormData();
    if (payload.file) {
      formData.append('document', payload.file);
    }
    if (payload.user_id) formData.append('user_id', String(payload.user_id));
    if (payload.title) formData.append('title', payload.title);
    if (payload.category) formData.append('category', payload.category);
    if (payload.location) formData.append('location', payload.location);
    if (payload.priority) formData.append('priority', payload.priority);
    if (payload.content_text) formData.append('content_text', payload.content_text);

    const { data } = await apiClient.post<{
      success: boolean;
      message?: string;
      document?: DocumentDto;
    }>('/documents/upload.php', formData, {
      timeout: 60000,
      onUploadProgress: (evt) => {
        if (payload.onProgress && evt.total) {
          payload.onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      },
    });

    if (!data.success || !data.document) {
      throw new Error(data.message || 'Upload failed');
    }
    return normalizeDocument(data.document);
  },

  async setPriority(documentId: number, priority: PriorityKey): Promise<void> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>(
      '/documents/set_priority.php',
      { document_id: documentId, priority }
    );
    if (!data.success) {
      throw new Error(data.message || 'Failed to update priority');
    }
  },

  async toggleBookmark(
    documentId: number,
    isBookmarked: boolean,
    isSaved?: boolean
  ): Promise<{ is_bookmarked: boolean; is_saved: boolean }> {
    const { data } = await apiClient.post<{
      success: boolean;
      message?: string;
      document?: { is_bookmarked: boolean; is_saved: boolean };
    }>('/documents/bookmark.php', {
      document_id: documentId,
      is_bookmarked: isBookmarked,
      is_saved: isSaved ?? isBookmarked,
    });

    if (!data.success || !data.document) {
      throw new Error(data.message || 'Failed to update bookmark');
    }
    return data.document;
  },

  async deleteDocument(documentId: number): Promise<string> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>(
      '/documents/delete.php',
      { document_id: documentId }
    );
    if (!data.success) {
      throw new Error(data.message || 'Failed to delete document');
    }
    return data.message || 'Document deleted.';
  },

  async shareDocument(payload: {
    document_id: number;
    recipient_name?: string;
    recipient_email?: string;
    permission: 'View Only' | 'Can Edit' | 'Full Access';
  }): Promise<ShareResultDto> {
    const { data } = await apiClient.post<{
      success: boolean;
      message?: string;
      share?: ShareResultDto;
    }>('/documents/share.php', payload);

    if (!data.success || !data.share) {
      throw new Error(data.message || 'Failed to create share link');
    }

    return {
      ...data.share,
      share_url: resolveBackendMediaUrl(data.share.share_url) || data.share.share_url,
    };
  },

  async getInsight(documentId: number, retry = false): Promise<DocumentInsightDto> {
    const { data } = await apiClient.get<{
      success: boolean;
      message?: string;
    } & DocumentInsightDto>('/documents/get_insight.php', {
      params: { document_id: documentId, retry: retry ? 1 : undefined },
      timeout: 60000,
    });

    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch document insights');
    }
    return data;
  },

  async convertToPdf(
    documentId: number,
    type: 'word' | 'ppt'
  ): Promise<{ pdfUrl: string; totalPages: number; fileName: string }> {
    const endpoint = type === 'word' ? '/documents/convert_word.php' : '/documents/convert_ppt.php';
    const body = new URLSearchParams();
    body.set('document_id', String(documentId));

    const { data } = await apiClient.post<{
      success: boolean;
      message?: string;
      pdfUrl?: string;
      totalPages?: number;
      fileName?: string;
    }>(endpoint, body, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 60000,
    });

    if (!data.success || !data.pdfUrl) {
      throw new Error(data.message || 'LibreOffice PDF conversion failed');
    }

    return {
      pdfUrl: resolveBackendMediaUrl(data.pdfUrl) || data.pdfUrl,
      totalPages: data.totalPages ?? 1,
      fileName: data.fileName || 'converted.pdf',
    };
  },
};
