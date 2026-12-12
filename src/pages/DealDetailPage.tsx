import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Sparkles, Trash2 } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button, ConfirmDialog, EmptyState, Input, Select, Textarea } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canManage, canWrite, formatCurrency, formatRelativeTime } from '@/src/lib/utils';
import { apiService, type AiBriefResponse } from '@/src/services/apiService';
import { createNote, deleteDeal, logActivity, updateDeal, updateDealStage } from '@/src/services/crmService';
import { DEFAULT_PIPELINE_STAGES } from '@/src/types/crm';

export function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const { activeWorkspaceId, currentRole, workspace, deals, pipelines, activities, notes } = useWorkspace();

  const deal = useMemo(() => deals.find((d) => d.id === id), [deals, id]);
  const pipeline = useMemo(
    () => pipelines.find((p) => p.id === deal?.pipelineId) || pipelines[0],
    [pipelines, deal]
  );
  const stages = pipeline?.stages || DEFAULT_PIPELINE_STAGES;
  const dealActivities = useMemo(() => activities.filter((a) => a.dealId === id), [activities, id]);
  const dealNotes = useMemo(() => notes.filter((n) => n.dealId === id), [notes, id]);

  const editable = canWrite(currentRole);
  const manageable = canManage(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';

  const [actTitle, setActTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [lossReason, setLossReason] = useState(deal?.lossReason || '');
  const [aiBrief, setAiBrief] = useState<AiBriefResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    setLossReason(deal?.lossReason || '');
    setAiBrief(null);
  }, [deal?.id, deal?.lossReason]);

  if (!deal) {
    return (
      <AppShell breadcrumbs={[{ label: 'Deals', to: '/deals' }, { label: 'Not Found' }]}>
        <EmptyState
          title="Deal not found"
          description="This deal may have been deleted."
          action={<Link to="/deals"><Button variant="outline">Back to Deals</Button></Link>}
        />
      </AppShell>
    );
  }

  const rightPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Deal Details</h3>
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-xs text-slate-500 mb-1">Stage</dt>
            <Select
              disabled={!editable}
              value={deal.stage}
              onChange={async (e) => {
                if (!activeWorkspaceId || !user) return;
                try {
                  const st = stages.find((s) => s.name === e.target.value);
                  await updateDealStage(activeWorkspaceId, deal, e.target.value, st?.probability ?? deal.probability, {
                    uid: user.uid,
                    name: actorName,
                  });
                  toast.success(`Stage updated to ${e.target.value}.`);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Failed to update stage.');
                }
              }}
            >
              {stages.map((s) => (
                <option key={s.id} value={s.name}>{s.name} ({s.probability}%)</option>
              ))}
            </Select>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Deal Value</dt>
            <dd className="font-mono font-semibold tabular-nums">{formatCurrency(deal.value, deal.currency || workspace?.currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Weighted Value</dt>
            <dd className="font-mono tabular-nums">
              {formatCurrency((deal.value * deal.probability) / 100, deal.currency || workspace?.currency)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Expected Close</dt>
            <dd className="tabular-nums">{deal.expectedCloseDate || '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Owner</dt>
            <dd>{deal.ownerName || '—'}</dd>
          </div>
          {deal.companyId && (
            <div className="flex justify-between">
              <dt className="text-slate-500">Company</dt>
              <dd><Link to={`/companies/${deal.companyId}`} className="underline">{deal.companyName}</Link></dd>
            </div>
          )}
          {deal.contactId && (
            <div className="flex justify-between">
              <dt className="text-slate-500">Contact</dt>
              <dd><Link to={`/contacts/${deal.contactId}`} className="underline">{deal.contactName}</Link></dd>
            </div>
          )}
        </dl>
      </div>

      {deal.stage.toLowerCase() === 'lost' && editable && (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <label className="block text-xs font-medium text-slate-600">Win/Loss Reason</label>
          <div className="flex gap-2">
            <Input
              value={lossReason}
              onChange={(e) => setLossReason(e.target.value)}
              placeholder="Pricing, timing, competitor..."
              className="h-8 text-xs"
            />
            <Button
              size="sm"
              onClick={async () => {
                if (!activeWorkspaceId || !user) return;
                try {
                  await updateDeal(activeWorkspaceId, deal.id, { lossReason }, { uid: user.uid, name: actorName });
                  toast.success('Loss reason saved.');
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Failed to save loss reason.');
                }
              }}
            >
              Save
            </Button>
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">AI Deal Brief</h3>
          <Button
            variant="outline"
            size="sm"
            disabled={aiLoading}
            onClick={async () => {
              setAiLoading(true);
              try {
                const payload = {
                  entityType: 'deal' as const,
                  name: deal.name,
                  details: `Stage: ${deal.stage}, Value: ${deal.value} ${deal.currency}, Probability: ${deal.probability}%, Company: ${deal.companyName || 'N/A'}, Description: ${deal.description || ''}`,
                  recentActivities: dealActivities.slice(0, 8).map((a) => a.title),
                };
                const brief = isDemoMode
                  ? apiService.demoPreviewBrief(payload)
                  : await apiService.generateBrief(payload);
                setAiBrief(brief);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Failed to analyze deal.');
              } finally {
                setAiLoading(false);
              }
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiLoading ? 'Analyzing...' : 'Analyze'}
          </Button>
        </div>
        {aiBrief && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <p className="text-slate-700 dark:text-slate-300">{aiBrief.summary}</p>
            {aiBrief.risks?.length > 0 && (
              <div>
                <div className="font-semibold mt-1">Risks</div>
                <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400">
                  {aiBrief.risks.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <AppShell
      breadcrumbs={[{ label: 'Deals', to: '/deals' }, { label: deal.name }]}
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
        <div className="flex items-center gap-3">
          <Link to="/deals" className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{deal.name}</h1>
            <p className="text-sm text-slate-500">
              {deal.stage} · {formatCurrency(deal.value, deal.currency)} · {deal.probability}% probability
            </p>
          </div>
        </div>

        {/* Visual Stage Stepper */}
        <div className="flex flex-wrap gap-1.5">
          {stages.map((s) => {
            const active = deal.stage === s.name;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!editable}
                onClick={async () => {
                  if (!activeWorkspaceId || !user || active) return;
                  try {
                    await updateDealStage(activeWorkspaceId, deal, s.name, s.probability, { uid: user.uid, name: actorName });
                    toast.success(`Moved to ${s.name}.`);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to move deal.');
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>

        {editable && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activeWorkspaceId || !user || !actTitle.trim()) return;
              try {
                await logActivity(activeWorkspaceId, {
                  type: 'deal_update',
                  title: actTitle,
                  dealId: deal.id,
                  companyId: deal.companyId,
                  contactId: deal.contactId,
                  actorId: user.uid,
                  actorName,
                });
                setActTitle('');
                toast.success('Deal activity logged.');
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Failed to log deal activity.');
              }
            }}
            className="flex gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4"
          >
            <Input value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="Log deal update, call, or milestone..." />
            <Button type="submit" size="sm">Log Update</Button>
          </form>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          <div className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Deal Activity Timeline</div>
          {dealActivities.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No deal activity recorded yet.</div>
          ) : (
            dealActivities.map((a) => (
              <div key={a.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">{a.title}</div>
                  {a.description && <div className="text-xs text-slate-500 mt-0.5">{a.description}</div>}
                  <div className="text-xs text-slate-400 mt-0.5">{a.actorName}</div>
                </div>
                <span className="text-xs text-slate-400">{formatRelativeTime(a.occurredAt || a.createdAt)}</span>
              </div>
            ))
          )}
        </div>

        {editable && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activeWorkspaceId || !user || !noteBody.trim()) return;
              try {
                await createNote(
                  activeWorkspaceId,
                  { title: `Deal Note — ${deal.name}`, content: noteBody, dealId: deal.id },
                  { uid: user.uid, name: actorName }
                );
                setNoteBody('');
                toast.success('Note saved.');
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Failed to save note.');
              }
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
          >
            <Textarea rows={2} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Add deal strategy note..." />
            <div className="flex justify-end"><Button type="submit" size="sm">Save Note</Button></div>
          </form>
        )}

        {dealNotes.length > 0 && (
          <div className="space-y-3">
            {dealNotes.map((n) => (
              <div key={n.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs text-slate-400">{n.createdByName} · {formatRelativeTime(n.createdAt)}</div>
                <p className="text-sm mt-1 whitespace-pre-wrap">{n.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Deal"
        description={`Delete "${deal.name}" permanently?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (activeWorkspaceId) {
            try {
              await deleteDeal(activeWorkspaceId, deal.id);
              toast.success('Deal deleted.');
              navigate('/deals');
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to delete deal.');
            }
          }
        }}
      />
    </AppShell>
  );
}
