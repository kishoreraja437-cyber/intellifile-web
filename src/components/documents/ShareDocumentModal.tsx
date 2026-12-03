import React, { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { Button, Modal, Select, TextInput } from '../ui';
import { documentService } from '../../services/documentService';
import { useToast } from '../../store/ToastContext';

interface ShareDocumentModalProps {
  open: boolean;
  onClose: () => void;
  documentId: number;
  documentTitle: string;
}

const PERMISSION_OPTIONS = [
  { value: 'View Only', label: 'View Only' },
  { value: 'Can Edit', label: 'Can Edit' },
  { value: 'Full Access', label: 'Full Access' },
];

export function ShareDocumentModal({
  open,
  onClose,
  documentId,
  documentTitle,
}: ShareDocumentModalProps) {
  const { showToast } = useToast();
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [permission, setPermission] = useState<'View Only' | 'Can Edit' | 'Full Access'>(
    'View Only'
  );
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setSharing(true);
    try {
      const res = await documentService.shareDocument({
        document_id: documentId,
        recipient_name: recipientName.trim() || undefined,
        recipient_email: recipientEmail.trim() || undefined,
        permission,
      });
      setShareUrl(res.share_url);
      showToast({ title: 'Share link generated', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Share failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setSharing(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleClose = () => {
    setShareUrl('');
    setRecipientName('');
    setRecipientEmail('');
    setCopied(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Share Document"
      description={documentTitle}
      size="sm"
    >
      {shareUrl ? (
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-muted)]">
            Share link generated with <strong className="text-[var(--text)]">{permission}</strong>{' '}
            permission:
          </p>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={shareUrl}
              className="flex-1 h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs text-[var(--text)]"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={handleCopy}
              leftIcon={copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <div className="flex justify-end pt-1">
            <Button onClick={handleClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleShare} className="space-y-3.5">
          <TextInput
            label="Recipient Name (Optional)"
            placeholder="Colleague or reviewer"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />
          <TextInput
            label="Recipient Email (Optional)"
            type="email"
            placeholder="reviewer@example.com"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
          />
          <Select
            label="Access Permission"
            value={permission}
            onChange={(e) =>
              setPermission(e.target.value as 'View Only' | 'Can Edit' | 'Full Access')
            }
            options={PERMISSION_OPTIONS}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" loading={sharing} leftIcon={<Share2 className="w-4 h-4" />}>
              Generate Link
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
