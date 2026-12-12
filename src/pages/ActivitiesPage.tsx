import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CalendarClock, CheckSquare, FileText, Mail, Phone, Plus, Search, Sparkles, TrendingUp } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button, EmptyState, Input, Modal, Select, Textarea } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canWrite, formatRelativeTime } from '@/src/lib/utils';
import { logActivity } from '@/src/services/crmService';
import type { ActivityType } from '@/src/types/crm';

const ACTIVITY_VISUALS: Record<string, { icon: React.ComponentType<{ className?: string }>; cls: string }> = {
  call: { icon: Phone, cls: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400' },
  email: { icon: Mail, cls: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400' },
  meeting: { icon: CalendarClock, cls: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400' },
  deal_update: { icon: TrendingUp, cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
  task: { icon: CheckSquare, cls: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
  note: { icon: FileText, cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  status_change: { icon: Sparkles, cls: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' },
};

export function ActivitiesPage() {
  const { user, profile } = useAuth();
  const { activeWorkspaceId, currentRole, activities, contacts, companies, deals } = useWorkspace();
  const editable = canWrite(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [type, setType] = useState<ActivityType>('call');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [contactId, setContactId] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [dealId, setDealId] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (typeFilter !== 'all' && a.type !== typeFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.description || ''} ${a.actorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, typeFilter, search]);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !title.trim() || saving) return;
    setSaving(true);
    try {
      await logActivity(activeWorkspaceId, {
        type,
        title,
        description: desc || undefined,
        contactId: contactId || undefined,
        companyId: companyId || undefined,
        dealId: dealId || undefined,
        actorId: user.uid,
        actorName,
      });
      setTitle('');
      setDesc('');
      setContactId('');
      setCompanyId('');
      setDealId('');
      setModalOpen(false);
      toast.success('Activity logged.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to log activity.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: 'Workspace' }, { label: 'Activities' }]}
      actions={
        editable ? (
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Log Activity
          </Button>
        ) : undefined
      }
    >
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search activity history..." className="pl-9" />
          </div>
          <Select className="w-44 h-9 text-xs" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">All Activity Types</option>
            <option value="call">Calls</option>
            <option value="email">Emails</option>
            <option value="meeting">Meetings</option>
            <option value="note">Notes</option>
            <option value="task">Tasks</option>
            <option value="deal_update">Deal Updates</option>
            <option value="status_change">Status Changes</option>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No activities recorded"
            description="Calls, emails, meetings, and deal stage updates appear chronologically here."
            action={editable ? <Button onClick={() => setModalOpen(true)}>Log First Activity</Button> : undefined}
          />
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((a) => {
              const cName = a.contactId ? contacts.find((c) => c.id === a.contactId)?.fullName : null;
              const compName = a.companyId ? companies.find((c) => c.id === a.companyId)?.name : null;
              const dName = a.dealId ? deals.find((d) => d.id === a.dealId)?.name : null;
              const vis = ACTIVITY_VISUALS[a.type] || ACTIVITY_VISUALS.note;
              const IconComp = vis.icon;
              return (
                <div key={a.id} className="p-4 flex items-start gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${vis.cls}`}>
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{a.title}</span>
                      <span className="text-xs text-slate-400 capitalize whitespace-nowrap">
                        {a.type.replace(/_/g, ' ')} · {formatRelativeTime(a.occurredAt || a.createdAt)}
                      </span>
                    </div>
                    {a.description && <p className="text-xs text-slate-600 dark:text-slate-400">{a.description}</p>}
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 pt-0.5">
                      <span>By {a.actorName}</span>
                      {cName && <Link to={`/contacts/${a.contactId}`} className="text-indigo-600 dark:text-indigo-400 hover:underline">· {cName}</Link>}
                      {compName && <Link to={`/companies/${a.companyId}`} className="text-indigo-600 dark:text-indigo-400 hover:underline">· {compName}</Link>}
                      {dName && <Link to={`/deals/${a.dealId}`} className="text-indigo-600 dark:text-indigo-400 hover:underline">· {dName}</Link>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Customer Activity" maxWidth="max-w-lg">
        <form onSubmit={handleLog} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Type</label>
              <Select value={type} onChange={(e) => setType(e.target.value as ActivityType)}>
                <option value="call">Call</option>
                <option value="email">Email</option>
                <option value="meeting">Meeting</option>
                <option value="note">Note</option>
              </Select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1">Summary *</label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Discovery call with VP of Ops" />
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
            <label className="block text-xs font-medium mb-1">Details</label>
            <Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Key takeaways and next steps..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Logging...' : 'Log Activity'}</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
