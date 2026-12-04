import React, { useRef, useState } from 'react';
import { FileUp, Sparkles, UploadCloud } from 'lucide-react';
import { Button, Modal, Select, TextInput } from '../ui';
import { aiService } from '../../services/aiService';
import { documentService } from '../../services/documentService';
import { authService } from '../../services/authService';
import { notifyNewDocumentAdded } from '../../utilities/webNotifications';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { DocumentDto, PriorityKey } from '../../types';

interface UploadDocumentModalProps {
  open: boolean;
  onClose: () => void;
  onUploaded: (doc: DocumentDto) => void;
}

const CATEGORY_OPTIONS = [
  { value: 'General', label: 'General' },
  { value: 'Assignment', label: 'Assignment' },
  { value: 'Notes', label: 'Notes' },
  { value: 'Project Report', label: 'Project Report' },
  { value: 'Research Paper', label: 'Research Paper' },
  { value: 'Finance', label: 'Finance' },
  { value: 'Resume', label: 'Resume' },
];

const PRIORITY_OPTIONS = [
  { value: '', label: 'Unassigned' },
  { value: 'IMPORTANT', label: 'High Priority' },
  { value: 'NORMAL', label: 'Medium Priority' },
  { value: 'LOW', label: 'Low Priority' },
];

export function UploadDocumentModal({ open, onClose, onUploaded }: UploadDocumentModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { user } = useAuthStore();
  const { showToast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState<PriorityKey | ''>('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [predicting, setPredicting] = useState(false);
  const [dragging, setDragging] = useState(false);

  const resetForm = () => {
    setFile(null);
    setTitle('');
    setCategory('General');
    setPriority('');
  };

  const handleFilePick = (picked: File | null) => {
    if (!picked) return;
    setFile(picked);
    if (!title.trim()) {
      setTitle(picked.name);
    }
  };

  const handlePredict = async () => {
    const cleanTitle = title.trim() || file?.name || '';
    if (!cleanTitle) {
      showToast({ title: 'Select a file or enter a title first', variant: 'warning' });
      return;
    }
    setPredicting(true);
    try {
      const pred = await aiService.predictPriority(cleanTitle, '');
      setCategory(pred.category);
      setPriority(pred.priority);
      showToast({
        title: 'AI suggested metadata',
        description: `Category: ${pred.category} • Priority synced`,
        variant: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Suggestion failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'warning',
      });
    } finally {
      setPredicting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !title.trim()) {
      showToast({ title: 'Please choose a file to upload', variant: 'warning' });
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const doc = await documentService.uploadDocument({
        file: file ?? undefined,
        user_id: user?.id,
        title: title.trim() || file?.name,
        category,
        priority,
        location: 'Web Workspace',
        onProgress: setUploadProgress,
      });
      showToast({
        title: 'Document uploaded & indexed',
        description: `${doc.title} is ready with AI Insights.`,
        variant: 'success',
      });
      if (user?.id) {
        authService
          .getSettings(user.id)
          .then((settings) => {
            if (settings?.new_doc_alerts !== false) {
              notifyNewDocumentAdded(doc.title, doc.id);
            }
          })
          .catch(() => {
            notifyNewDocumentAdded(doc.title, doc.id);
          });
      } else {
        notifyNewDocumentAdded(doc.title, doc.id);
      }
      resetForm();
      onUploaded(doc);
      onClose();
    } catch (err) {
      showToast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Unable to upload file.',
        variant: 'danger',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!uploading) onClose();
      }}
      title="Upload Document"
      description="Upload PDF, Word, PowerPoint, or text documents up to 25 MB. Text & AI insights generate automatically."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFilePick(e.dataTransfer.files?.[0] ?? null);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
            dragging
              ? 'border-[var(--primary)] bg-[var(--container)]/40'
              : 'border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:border-[var(--primary)]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.csv,.xls,.xlsx"
            onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
            className="hidden"
          />
          <div className="w-11 h-11 mx-auto rounded-xl bg-[var(--container)]/80 text-[var(--primary-dark)] flex items-center justify-center mb-2.5">
            <UploadCloud className="w-5 h-5" />
          </div>
          {file ? (
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[var(--text)]">{file.name}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • Click to replace
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[var(--text)]">
                Drop document here or click to browse
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT (max 25 MB)
              </p>
            </div>
          )}
        </div>

        <TextInput
          label="Document Title"
          placeholder="Document filename or title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={CATEGORY_OPTIONS}
          />
          <Select
            label="Priority (Optional)"
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityKey | '')}
            options={PRIORITY_OPTIONS}
          />
        </div>

        {uploading && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[var(--text-muted)]">
              <span>{uploadProgress < 100 ? 'Uploading file...' : 'Extracting text & generating AI insights...'}</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
              <div
                className="h-full bg-[var(--primary)] transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={predicting}
            onClick={handlePredict}
            leftIcon={<Sparkles className="w-4 h-4" />}
          >
            Auto-Suggest Category & Priority
          </Button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" disabled={uploading} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={uploading} leftIcon={<FileUp className="w-4 h-4" />}>
              {uploading ? 'Uploading & Analyzing...' : 'Upload'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
