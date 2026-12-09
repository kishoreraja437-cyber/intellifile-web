import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Modal,
  PriorityBadge,
  Select,
  Tabs,
  TextArea,
  TextInput,
  type TabOption,
} from '../../components/ui';
import { documentService } from '../../services/documentService';
import { reminderService, type ReminderPriority, type ReminderRecord } from '../../services/reminderService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { DocumentDto, PriorityKey, ReminderItemDto } from '../../types';

type ReminderTab = 'ALL' | 'UPCOMING' | 'HIGH' | 'COMPLETED';

function toBackendPriority(p: PriorityKey): ReminderPriority {
  if (p === 'IMPORTANT') return 'HIGH';
  if (p === 'LOW') return 'LOW';
  return 'MEDIUM';
}

function toFrontendPriority(p: ReminderPriority): PriorityKey {
  if (p === 'HIGH') return 'IMPORTANT';
  if (p === 'LOW') return 'LOW';
  return 'NORMAL';
}

function mapRecordToDto(r: ReminderRecord): ReminderItemDto {
  return {
    id: String(r.id),
    title: r.title,
    note: '',
    dueDate: r.due_date.replace(' ', 'T').slice(0, 16),
    priority: toFrontendPriority(r.priority),
    completed: r.status === 'COMPLETED',
    documentId: r.document_id ?? undefined,
    documentTitle: r.document_name ?? undefined,
    source: r.source,
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

export function RemindersPage() {
  const { user } = useAuthStore();
  const { showToast } = useToast();

  const [reminders, setReminders] = useState<ReminderItemDto[]>([]);
  const [docs, setDocs] = useState<DocumentDto[]>([]);
  const [tab, setTab] = useState<ReminderTab>('ALL');
  const [scanningDeadlines, setScanningDeadlines] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<PriorityKey>('IMPORTANT');
  const [linkedDocId, setLinkedDocId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ReminderItemDto | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    reminderService
      .listReminders(user.id)
      .then((records) => setReminders(records.map(mapRecordToDto)))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    documentService
      .listDocuments()
      .then(setDocs)
      .catch(() => {});
  }, []);

  const openNewModal = () => {
    setEditingId(null);
    setTitle('');
    setNote('');
    const tomorrow = new Date(Date.now() + 86400000);
    setDueDate(tomorrow.toISOString().slice(0, 16));
    setPriority('IMPORTANT');
    setLinkedDocId('');
    setModalOpen(true);
  };

  const openEditModal = (item: ReminderItemDto) => {
    setEditingId(item.id);
    setTitle(item.title);
    setNote(item.note);
    setDueDate(item.dueDate);
    setPriority(item.priority);
    setLinkedDocId(item.documentId ? String(item.documentId) : '');
    setModalOpen(true);
  };

  const handleSaveReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !dueDate) return;

    const matchedDoc = linkedDocId ? docs.find((d) => String(d.id) === linkedDocId) : undefined;
    const normalizedDue = dueDate.length === 16 ? `${dueDate.replace('T', ' ')}:00` : dueDate.replace('T', ' ');

    try {
      if (editingId) {
        const updated = await reminderService.updateReminder({
          id: Number(editingId),
          user_id: user.id,
          title: title.trim(),
          due_date: normalizedDue,
          priority: toBackendPriority(priority),
          document_id: matchedDoc?.id ?? null,
          document_name: matchedDoc?.title ?? null,
        });
        setReminders((prev) =>
          prev.map((r) => (r.id === editingId ? { ...mapRecordToDto(updated), note: note.trim() } : r))
        );
        showToast({ title: 'Reminder updated', variant: 'success' });
      } else {
        const created = await reminderService.createReminder({
          user_id: user.id,
          title: title.trim(),
          due_date: normalizedDue,
          priority: toBackendPriority(priority),
          source: 'MANUAL',
          document_id: matchedDoc?.id ?? null,
          document_name: matchedDoc?.title ?? null,
        });
        setReminders((prev) => [{ ...mapRecordToDto(created), note: note.trim() }, ...prev]);
        showToast({ title: 'Reminder scheduled', variant: 'success' });
      }
      setModalOpen(false);
    } catch {
      showToast({ title: 'Could not save reminder', variant: 'danger' });
    }
  };

  const scanDocumentsForDeadlines = async () => {
    setScanningDeadlines(true);
    try {
      const library = docs.length > 0 ? docs : await documentService.listDocuments();
      const deadlinePattern =
        /\b(deadline|due date|submit by|expires on|exam date|review by)\b[^.\n]{0,80}/i;
      const isoDatePattern = /\b(202\d-\d{2}-\d{2})\b/;

      let added = 0;
      const newItems: ReminderItemDto[] = [];

      for (const doc of library) {
        const alreadyExists = reminders.some((r) => r.documentId === doc.id);
        if (alreadyExists) continue;

        const haystack = `${doc.title}\n${doc.content_text ?? ''}`;
        const hit = haystack.match(deadlinePattern);
        const dateHit = haystack.match(isoDatePattern);

        if (hit || dateHit || doc.priority === 'IMPORTANT') {
          const suggestedDate = dateHit
            ? `${dateHit[1]} 09:00:00`
            : `${new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)} 09:00:00`;

          const created = await reminderService.createReminder({
            user_id: user!.id,
            title: `Review ${doc.title}`,
            due_date: suggestedDate,
            priority: toBackendPriority(doc.priority ?? 'NORMAL'),
            source: 'AI_DETECTED',
            document_id: doc.id,
            document_name: doc.title,
          });
          newItems.push({
            ...mapRecordToDto(created),
            note: hit
              ? hit[0].trim()
              : doc.priority === 'IMPORTANT'
                ? 'Flagged as High priority in your workspace.'
                : 'Detected scheduled date reference inside document.',
          });
          added += 1;
        }
      }

      if (newItems.length > 0) {
        setReminders((prev) => [...newItems, ...prev]);
      }
      showToast({
        title: added > 0 ? `Detected ${added} document reminder(s)` : 'No new deadlines found',
        description:
          added > 0
            ? 'Smart reminders added from your High priority and dated documents.'
            : 'All matching documents already have reminders.',
        variant: added > 0 ? 'success' : 'info',
      });
    } catch {
      showToast({ title: 'Could not scan documents', variant: 'danger' });
    } finally {
      setScanningDeadlines(false);
    }
  };

  const toggleCompleted = async (id: string) => {
    if (!user) return;
    const target = reminders.find((r) => r.id === id);
    if (!target) return;
    const nextStatus = target.completed ? 'ACTIVE' : 'COMPLETED';
    try {
      await reminderService.updateReminder({
        id: Number(id),
        user_id: user.id,
        status: nextStatus,
      });
      setReminders((prev) =>
        prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
      );
    } catch {
      showToast({ title: 'Could not update reminder', variant: 'danger' });
    }
  };

  const deleteReminder = async (id: string) => {
    if (!user) return;
    try {
      await reminderService.deleteReminder(Number(id), user.id);
      setReminders((prev) => prev.filter((r) => r.id !== id));
      setSelectedIds((prev) => prev.filter((sid) => sid !== id));
      showToast({ title: 'Reminder deleted', variant: 'info' });
    } catch {
      showToast({ title: 'Could not delete reminder', variant: 'danger' });
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (!user || selectedIds.length === 0) return;
    setBulkDeleting(true);
    try {
      const results = await Promise.allSettled(
        selectedIds.map((id) => reminderService.deleteReminder(Number(id), user.id))
      );
      const deletedIds = new Set(
        selectedIds.filter((_, idx) => results[idx].status === 'fulfilled')
      );
      if (deletedIds.size > 0) {
        setReminders((prev) => prev.filter((r) => !deletedIds.has(r.id)));
        setSelectedIds((prev) => prev.filter((id) => !deletedIds.has(id)));
        showToast({
          title: `Deleted ${deletedIds.size} reminder(s)`,
          variant: 'info',
        });
      }
      if (deletedIds.size < selectedIds.length) {
        showToast({
          title: 'Some reminders could not be deleted',
          variant: 'warning',
        });
      }
    } finally {
      setBulkDeleting(false);
      setBulkDeleteOpen(false);
    }
  };

  const filtered = useMemo(() => {
    if (tab === 'COMPLETED') return reminders.filter((r) => r.completed);
    if (tab === 'HIGH') return reminders.filter((r) => !r.completed && r.priority === 'IMPORTANT');
    if (tab === 'UPCOMING') return reminders.filter((r) => !r.completed);
    return reminders.filter((r) => !r.completed);
  }, [reminders, tab]);

  const tabOptions: TabOption<ReminderTab>[] = [
    { id: 'ALL', label: 'All', count: reminders.filter((r) => !r.completed).length },
    { id: 'UPCOMING', label: 'Active', count: reminders.filter((r) => !r.completed).length },
    {
      id: 'HIGH',
      label: 'High Priority',
      count: reminders.filter((r) => !r.completed && r.priority === 'IMPORTANT').length,
    },
    { id: 'COMPLETED', label: 'Completed', count: reminders.filter((r) => r.completed).length },
  ];

  return (
    <MainLayout
      pageTitle="Smart Reminders"
      pageSubtitle="Track document deadlines manually or auto-detect due dates from your IntelliFile library"
    >
      <div className="space-y-6">
        <Card padding="md" className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <Tabs options={tabOptions} value={tab} onChange={setTab} />
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              size="sm"
              variant="secondary"
              loading={scanningDeadlines}
              onClick={scanDocumentsForDeadlines}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Scan Documents for Deadlines
            </Button>
            <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={openNewModal}>
              Add Reminder
            </Button>
          </div>
        </Card>

        {filtered.length === 0 ? (
          <EmptyState
            title="No reminders in this view"
            description='Add a manual reminder or click "Scan Documents for Deadlines" to create smart follow-ups from your uploaded files.'
            icon={<Bell className="w-6 h-6" />}
            action={
              <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={openNewModal}>
                Create Reminder
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
              <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[var(--text)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={
                    filtered.length > 0 &&
                    filtered.every((item) => selectedIds.includes(item.id))
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedIds(filtered.map((item) => item.id));
                    } else {
                      const visibleIds = new Set(filtered.map((item) => item.id));
                      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
                    }
                  }}
                  className="h-4 w-4 rounded border-[var(--border)] accent-[var(--primary)] cursor-pointer"
                />
                <span>
                  {selectedIds.length > 0
                    ? `${selectedIds.length} selected`
                    : `Select All (${filtered.length})`}
                </span>
              </label>

              {selectedIds.length > 0 && (
                <Button
                  size="sm"
                  variant="danger"
                  loading={bulkDeleting}
                  onClick={() => setBulkDeleteOpen(true)}
                  leftIcon={<Trash2 className="w-4 h-4" />}
                >
                  Delete Selected ({selectedIds.length})
                </Button>
              )}
            </div>

            {filtered.map((item) => (
              <Card key={item.id} padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.title}`}
                    checked={selectedIds.includes(item.id)}
                    onChange={() => toggleSelect(item.id)}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-[var(--border)] accent-[var(--primary)] cursor-pointer"
                  />
                  <button
                    type="button"
                    aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                    onClick={() => toggleCompleted(item.id)}
                    className={`mt-0.5 shrink-0 cursor-pointer ${
                      item.completed ? 'text-[var(--success)]' : 'text-[var(--text-subtle)] hover:text-[var(--primary)]'
                    }`}
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm font-bold ${
                          item.completed
                            ? 'line-through text-[var(--text-subtle)]'
                            : 'text-[var(--text)]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <PriorityBadge priority={item.priority} />
                      {item.source === 'AI_DETECTED' && <Badge variant="aqua">Smart Detected</Badge>}
                    </div>

                    {item.note && (
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">{item.note}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-subtle)] pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5" />
                        {new Date(item.dueDate).toLocaleString()}
                      </span>
                      {item.documentId && item.documentTitle && (
                        <Link
                          to={`/files/${item.documentId}`}
                          className="font-semibold text-[var(--primary-dark)] hover:underline"
                        >
                          {item.documentTitle}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                    onClick={() => openEditModal(item)}
                  >
                    Edit
                  </Button>
                  <button
                    type="button"
                    aria-label="Delete reminder"
                    onClick={() => setDeleteTarget(item)}
                    className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Reminder' : 'New Document Reminder'}
        size="sm"
      >
        <form onSubmit={handleSaveReminder} className="space-y-3.5">
          <TextInput
            label="Reminder Title"
            placeholder="e.g. Review compliance report"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <TextInput
            label="Due Date & Time"
            type="datetime-local"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityKey)}
            options={[
              { value: 'IMPORTANT', label: 'High Priority' },
              { value: 'NORMAL', label: 'Medium Priority' },
              { value: 'LOW', label: 'Low Priority' },
            ]}
          />
          <Select
            label="Link to Document (Optional)"
            value={linkedDocId}
            onChange={(e) => setLinkedDocId(e.target.value)}
            options={[
              { value: '', label: 'None' },
              ...docs.map((d) => ({ value: String(d.id), label: d.title })),
            ]}
          />
          <TextArea
            label="Notes (Optional)"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingId ? 'Update' : 'Save Reminder'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteReminder(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Delete Reminder?"
        message={`Remove reminder "${deleteTarget?.title ?? ''}"?`}
        confirmLabel="Delete"
        danger
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Delete Selected Reminders?"
        message={`Remove ${selectedIds.length} selected reminder(s)? This cannot be undone.`}
        confirmLabel="Delete All Selected"
        danger
      />
    </MainLayout>
  );
}
