import React, { useMemo, useState } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek, subMonths } from 'date-fns';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button, Input, Modal, Select } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canWrite, cn } from '@/src/lib/utils';
import { createTask } from '@/src/services/crmService';

export function CalendarPage() {
  const { user, profile } = useAuth();
  const { activeWorkspaceId, currentRole, tasks, contacts, deals } = useWorkspace();
  const editable = canWrite(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';

  const [cursor, setCursor] = useState(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('10:45');
  const [contactId, setContactId] = useState('');
  const [dealId, setDealId] = useState('');
  const [saving, setSaving] = useState(false);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const upcomingMeetings = useMemo(
    () =>
      tasks
        .filter((t) => t.isMeeting && t.status !== 'cancelled')
        .sort((a, b) =>
          (a.meetingStart || `${a.dueDate}T00:00`).localeCompare(b.meetingStart || `${b.dueDate}T00:00`)
        )
        .slice(0, 10),
    [tasks]
  );

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !title.trim() || saving) return;
    if (endTime <= startTime) {
      toast.error('End time must be after start time.');
      return;
    }
    setSaving(true);
    try {
      await createTask(
        activeWorkspaceId,
        {
          title,
          assigneeId: user.uid,
          assigneeName: actorName,
          contactId: contactId || undefined,
          dealId: dealId || undefined,
          priority: 'medium',
          dueDate: date,
          status: 'todo',
          isMeeting: true,
          meetingStart: `${date}T${startTime}`,
          meetingEnd: `${date}T${endTime}`,
        },
        { uid: user.uid, name: actorName }
      );
      setTitle('');
      setContactId('');
      setDealId('');
      setModalOpen(false);
      toast.success('Meeting scheduled.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to schedule meeting.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: 'Workspace' }, { label: 'Calendar' }]}
      actions={
        editable ? (
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Schedule Meeting
          </Button>
        ) : undefined
      }
      rightPanel={
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Upcoming Meetings</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingMeetings.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No meetings scheduled.</p>
            ) : (
              upcomingMeetings.map((m) => (
                <div key={m.id} className="py-3">
                  <div className="text-sm font-medium">{m.title}</div>
                  <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                    {m.dueDate} {m.meetingStart ? `· ${m.meetingStart.slice(11)}` : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {format(cursor, 'MMMM yyyy')}
          </h1>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => setCursor(subMonths(cursor, 1))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>
              Today
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCursor(addMonths(cursor, 1))}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-xs font-medium text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="px-3 py-2 text-center">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
            {days.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const dayTasks = tasks.filter((t) => t.dueDate === iso);
              const inMonth = isSameMonth(day, cursor);
              const isToday = iso === format(new Date(), 'yyyy-MM-dd');
              return (
                <div
                  key={iso}
                  onClick={() => {
                    if (editable) {
                      setDate(iso);
                      setModalOpen(true);
                    }
                  }}
                  className={cn(
                    'min-h-[104px] p-2 transition-colors',
                    !inMonth && 'bg-slate-50/60 dark:bg-slate-950/60 text-slate-400',
                    editable && 'hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer'
                  )}
                >
                  <div
                    className={cn(
                      'text-xs font-mono tabular-nums mb-1 w-6 h-6 flex items-center justify-center rounded-md',
                      isToday && 'bg-indigo-600 text-white font-semibold shadow-xs'
                    )}
                  >
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-1">
                    {dayTasks.slice(0, 3).map((t) => (
                      <div
                        key={t.id}
                        className={cn(
                          'text-[11px] px-1.5 py-0.5 rounded truncate font-medium',
                          t.isMeeting
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900/70'
                        )}
                      >
                        {t.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Meeting" maxWidth="max-w-md">
        <form onSubmit={handleSchedule} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Meeting Title *</label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Discovery Call" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Start</label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">End</label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Contact</label>
              <Select value={contactId} onChange={(e) => setContactId(e.target.value)}>
                <option value="">None</option>
                {contacts.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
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
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Scheduling...' : 'Schedule'}</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
