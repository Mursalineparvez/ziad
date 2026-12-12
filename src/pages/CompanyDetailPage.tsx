import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Sparkles, Trash2 } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import {
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Select,
  SemanticStatus,
  Textarea,
} from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canManage, canWrite, formatCurrency, formatRelativeTime, sanitizeUrl } from '@/src/lib/utils';
import { apiService, type AiBriefResponse } from '@/src/services/apiService';
import { createNote, deleteCompany, logActivity, updateContact } from '@/src/services/crmService';

export function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const { activeWorkspaceId, currentRole, workspace, companies, contacts, deals, activities, notes } = useWorkspace();

  const company = useMemo(() => companies.find((c) => c.id === id), [companies, id]);
  const companyContacts = useMemo(() => contacts.filter((c) => c.companyId === id), [contacts, id]);
  const unlinkedContacts = useMemo(() => contacts.filter((c) => c.companyId !== id), [contacts, id]);
  const companyDeals = useMemo(() => deals.filter((d) => d.companyId === id), [deals, id]);
  const companyActivities = useMemo(() => activities.filter((a) => a.companyId === id), [activities, id]);
  const companyNotes = useMemo(() => notes.filter((n) => n.companyId === id), [notes, id]);

  const editable = canWrite(currentRole);
  const manageable = canManage(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';

  const [tab, setTab] = useState<'overview' | 'contacts' | 'deals' | 'notes'>('overview');
  const [linkContactId, setLinkContactId] = useState('');
  const [actTitle, setActTitle] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [aiBrief, setAiBrief] = useState<AiBriefResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    setAiBrief(null);
  }, [id]);

  if (!company) {
    return (
      <AppShell breadcrumbs={[{ label: 'Companies', to: '/companies' }, { label: 'Not Found' }]}>
        <EmptyState
          title="Company not found"
          description="This company does not exist in the current workspace."
          action={<Link to="/companies"><Button variant="outline">Back to Companies</Button></Link>}
        />
      </AppShell>
    );
  }

  const totalDealValue = companyDeals.reduce((sum, d) => sum + (d.value || 0), 0);

  const rightPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Company Profile</h3>
        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd><SemanticStatus status={company.status} /></dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Industry</dt><dd>{company.industry || '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Size</dt><dd>{company.companySize || '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Revenue</dt><dd className="font-mono tabular-nums">{company.annualRevenue ? formatCurrency(company.annualRevenue, workspace?.currency) : '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Location</dt><dd>{company.location || '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Pipeline Value</dt><dd className="font-mono tabular-nums">{formatCurrency(totalDealValue, workspace?.currency)}</dd></div>
          {company.website && sanitizeUrl(company.website) && (
            <div className="flex justify-between">
              <dt className="text-slate-500">Website</dt>
              <dd><a href={sanitizeUrl(company.website)} target="_blank" rel="noreferrer" className="underline text-xs">Visit &rarr;</a></dd>
            </div>
          )}
        </dl>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">AI Account Brief</h3>
          <Button
            variant="outline"
            size="sm"
            disabled={aiLoading}
            onClick={async () => {
              setAiLoading(true);
              try {
                const payload = {
                  entityType: 'company' as const,
                  name: company.name,
                  details: `Industry: ${company.industry || 'N/A'}, Revenue: ${company.annualRevenue || 0}, Contacts: ${companyContacts.length}, Deals: ${companyDeals.length} ($${totalDealValue}), Description: ${company.description || ''}`,
                  recentActivities: companyActivities.slice(0, 8).map((a) => `${a.type}: ${a.title}`),
                };
                const brief = isDemoMode
                  ? apiService.demoPreviewBrief(payload)
                  : await apiService.generateBrief(payload);
                setAiBrief(brief);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Failed to generate account brief.');
              } finally {
                setAiLoading(false);
              }
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiLoading ? 'Analyzing...' : 'Generate'}
          </Button>
        </div>
        {aiBrief && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <p className="text-slate-700 dark:text-slate-300">{aiBrief.summary}</p>
            {aiBrief.nextActions?.length > 0 && (
              <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400 space-y-0.5">
                {aiBrief.nextActions.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <AppShell
      breadcrumbs={[{ label: 'Companies', to: '/companies' }, { label: company.name }]}
      rightPanel={rightPanel}
      actions={
        manageable ? (
          <Button variant="ghost" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="w-4 h-4 text-red-500" />
          </Button>
        ) : undefined
      }
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link to="/companies" className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Avatar src={company.logoURL} name={company.name} size="lg" />
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{company.name}</h1>
            <p className="text-sm text-slate-500">
              {[company.industry, company.location, company.companySize].filter(Boolean).join(' · ') || 'Company Account'}
            </p>
          </div>
        </div>

        {company.description && (
          <p className="text-sm text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            {company.description}
          </p>
        )}

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg w-fit border border-slate-200 dark:border-slate-800">
          {(['overview', 'contacts', 'deals', 'notes'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                tab === t
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t === 'overview' ? `Activity (${companyActivities.length})` : t === 'contacts' ? `Contacts (${companyContacts.length})` : t === 'deals' ? `Deals (${companyDeals.length})` : `Notes (${companyNotes.length})`}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="space-y-4">
            {editable && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!activeWorkspaceId || !user || !actTitle.trim()) return;
                  try {
                    await logActivity(activeWorkspaceId, {
                      type: 'meeting',
                      title: actTitle,
                      companyId: company.id,
                      actorId: user.uid,
                      actorName,
                    });
                    setActTitle('');
                    toast.success('Activity recorded.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to log activity.');
                  }
                }}
                className="flex gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4"
              >
                <Input value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder={`Log call, email, or meeting with ${company.name}...`} />
                <Button type="submit" size="sm">Log Activity</Button>
              </form>
            )}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {companyActivities.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No company activities logged yet.</div>
              ) : (
                companyActivities.map((a) => (
                  <div key={a.id} className="p-4 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">{a.title}</div>
                      <div className="text-xs text-slate-500">{a.actorName} · {a.type}</div>
                    </div>
                    <span className="text-xs text-slate-400">{formatRelativeTime(a.occurredAt || a.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'contacts' && (
          <div className="space-y-4">
            {editable && unlinkedContacts.length > 0 && (
              <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <Select value={linkContactId} onChange={(e) => setLinkContactId(e.target.value)} className="flex-1">
                  <option value="">Associate an existing contact with {company.name}...</option>
                  {unlinkedContacts.map((c) => (
                    <option key={c.id} value={c.id}>{c.fullName} {c.email ? `(${c.email})` : ''}</option>
                  ))}
                </Select>
                <Button
                  size="sm"
                  disabled={!linkContactId}
                  onClick={async () => {
                    if (!activeWorkspaceId || !user || !linkContactId) return;
                    try {
                      await updateContact(
                        activeWorkspaceId,
                        linkContactId,
                        { companyId: company.id, companyName: company.name },
                        { uid: user.uid, name: actorName }
                      );
                      setLinkContactId('');
                      toast.success('Contact linked to company.');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Failed to link contact.');
                    }
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Link Contact
                </Button>
              </div>
            )}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {companyContacts.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No contacts associated with this company yet.</div>
              ) : (
                companyContacts.map((c) => (
                  <Link key={c.id} to={`/contacts/${c.id}`} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <div className="flex items-center gap-3">
                      <Avatar src={c.photoURL} name={c.fullName} size="sm" />
                      <div>
                        <div className="text-sm font-medium">{c.fullName}</div>
                        <div className="text-xs text-slate-500">{c.jobTitle || c.email || '—'}</div>
                      </div>
                    </div>
                    <SemanticStatus status={c.status} />
                  </Link>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'deals' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {companyDeals.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No deals associated with this company.</div>
            ) : (
              companyDeals.map((d) => (
                <Link key={d.id} to={`/deals/${d.id}`} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <div>
                    <div className="text-sm font-medium">{d.name}</div>
                    <div className="text-xs text-slate-500">{d.stage} · {d.probability}%</div>
                  </div>
                  <span className="font-mono font-semibold text-sm tabular-nums">{formatCurrency(d.value, d.currency)}</span>
                </Link>
              ))
            )}
          </div>
        )}

        {tab === 'notes' && (
          <div className="space-y-4">
            {editable && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!activeWorkspaceId || !user || !noteBody.trim()) return;
                  try {
                    await createNote(
                      activeWorkspaceId,
                      { title: noteTitle || `Account Note — ${company.name}`, content: noteBody, companyId: company.id },
                      { uid: user.uid, name: actorName }
                    );
                    setNoteTitle('');
                    setNoteBody('');
                    toast.success('Note added.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to save note.');
                  }
                }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <Input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Note title..." />
                <Textarea rows={3} required value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Write account notes..." />
                <div className="flex justify-end"><Button type="submit" size="sm">Save Note</Button></div>
              </form>
            )}
            <div className="space-y-3">
              {companyNotes.map((n) => (
                <div key={n.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-sm font-semibold">{n.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{n.createdByName} · {formatRelativeTime(n.createdAt)}</div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-2 whitespace-pre-wrap">{n.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Company"
        description={`Delete "${company.name}" permanently?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (activeWorkspaceId) {
            try {
              await deleteCompany(activeWorkspaceId, company.id);
              toast.success('Company deleted.');
              navigate('/companies');
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to delete company.');
            }
          }
        }}
      />
    </AppShell>
  );
}
