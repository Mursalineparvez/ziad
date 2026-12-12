import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button, EmptyState, Input, Modal, Select, SemanticStatus, Textarea } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canWrite, cn } from '@/src/lib/utils';
import { createTask, deleteTask, updateTask } from '@/src/services/crmService';
import type { TaskPriority, TaskStatus } from '@/src/types/crm';

export function TasksPage() {
  const { user, profile } = useAuth();
  const { activeWorkspaceId, currentRole, tasks, members, contacts, companies, deals } = useWorkspace();
  const editable = canWrite(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';

  const [filter, setFilter] = useState<'all' | 'open' | 'overdue' | 'completed'>('open');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [contactId, setContactId] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [dealId, setDealId] = useState('');
  const [saving, setSaving] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'open') return t.status === 'todo' || t.status === 'in_progress';
      if (filter === 'completed') return t.status === 'completed';
      if (filter === 'overdue') return (t.status === 'todo' || t.status === 'in_progress') && t.dueDate && t.dueDate < todayStr;
      return true;
    });
  }, [tasks, filter, todayStr]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !title.trim()) return;
    setSaving(true);
    try {
      const targetMember = members.find((m) => m.userId === (assigneeId || user.uid));
      await createTask(
        activeWorkspaceId,
        {
          title,
          description: desc || undefined,
          assigneeId: targetMember?.userId || user.uid,
          assigneeName: targetMember?.displayName || actorName,
          contactId: contactId || undefined,
          companyId: companyId || undefined,
          dealId: dealId || undefined,
          priority,
          dueDate,
          status: 'todo',
          isMeeting: false,
        },
        { uid: user.uid, name: actorName }
      );
      setTitle('');
      setDesc('');
      setAssigneeId('');
      setPriority('medium');
      setContactId('');
      setCompanyId('');
      setDealId('');
      setModalOpen(false);
      toast.success('Task created.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: 'Workspace' }, { label: 'Tasks' }]}
      actions={
        editable ? (
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            New Task
          </Button>
        ) : undefined
      }
    >
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
            {(['open', 'overdue', 'completed', 'all'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                  filter === f
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">{filtered.length} tasks</div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No tasks in this view"
            description="Create follow-up tasks linked to contacts, companies, or deals to keep deals moving."
            action={editable ? <Button onClick={() => setModalOpen(true)}>Create Task</Button> : undefined}
          />
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((t) => {
              const overdue = (t.status === 'todo' || t.status === 'in_progress') && t.dueDate && t.dueDate < todayStr;
              return (
                <div key={t.id} className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      disabled={!editable}
                      onClick={async () => {
                        if (!activeWorkspaceId || !user) return;
                        try {
                          const nextStatus: TaskStatus = t.status === 'completed' ? 'todo' : 'completed';
                          await updateTask(activeWorkspaceId, t, { status: nextStatus }, { uid: user.uid, name: actorName });
                          toast.success(nextStatus === 'completed' ? 'Task completed.' : 'Task reopened.');
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : 'Failed to update task.');
                        }
                      }}
                      className={cn(
                        'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors',
                        t.status === 'completed'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 hover:border-slate-500'
                      )}
                    >
                      {t.status === 'completed' && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0">
                      <div className={cn('text-sm font-medium truncate', t.status === 'completed' && 'line-through text-slate-400')}>
                        {t.title}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span>{t.assigneeName || 'Unassigned'}</span>
                        <span>·</span>
                        <span className={cn('tabular-nums', overdue && 'text-red-600 font-medium')}>
                          Due {t.dueDate || '—'} {overdue ? '(Overdue)' : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <SemanticStatus status={t.priority} />
                    {editable && (
                      <Select
                        className="h-7 text-xs w-28"
                        value={t.status}
                        onChange={async (e) => {
                          if (!activeWorkspaceId || !user) return;
                          try {
                            await updateTask(activeWorkspaceId, t, { status: e.target.value as TaskStatus }, { uid: user.uid, name: actorName });
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : 'Failed to update task status.');
                          }
                        }}
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </Select>
                    )}
                    {editable && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!activeWorkspaceId) return;
                          try {
                            await deleteTask(activeWorkspaceId, t.id);
                            toast.success('Task deleted.');
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : 'Failed to delete task.');
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Task" maxWidth="max-w-lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Task Title *</label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Send updated pricing proposal" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Assignee</label>
              <Select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                <option value="">Myself ({actorName})</option>
                {members.map((m) => <option key={m.userId} value={m.userId}>{m.displayName}</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Priority</label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Due Date</label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Contact</label>
              <Select value={contactId} onChange={(e) => setContactId(e.target.value)}>
                <option value="">None</option>
                {contacts.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Company</label>
              <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                <option value="">None</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Deal</label>
              <Select value={dealId} onChange={(e) => setDealId(e.target.value)}>
                <option value="">None</option>
                {deals.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <Textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Notes or checklist..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Create Task'}</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
