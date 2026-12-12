import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Kanban, Layers, List, Plus, Search, Settings2, Target, TrendingUp, Trophy } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import {
  Button,
  Input,
  Modal,
  Select,
  SemanticStatus,
  Textarea,
} from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canManage, canWrite, cn, formatCurrency, generateId } from '@/src/lib/utils';
import { createDeal, createPipeline, updateDealStage, updatePipeline } from '@/src/services/crmService';
import { DEFAULT_PIPELINE_STAGES, type Deal, type PipelineStage } from '@/src/types/crm';

function DealCard({ deal, currency, isDragging }: { deal: Deal; currency: string; isDragging?: boolean }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: deal.id,
    data: { deal },
  });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2 cursor-grab active:cursor-grabbing hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-xs transition-all duration-150',
        isDragging && 'opacity-50'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/deals/${deal.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline leading-snug"
        >
          {deal.name}
        </Link>
      </div>
      <div className="text-xs text-slate-500 truncate">
        {[deal.companyName, deal.contactName].filter(Boolean).join(' · ') || 'No linked account'}
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
        <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
          {formatCurrency(deal.value, deal.currency || currency)}
        </span>
        <span className="text-slate-400">
          {deal.probability}% {deal.expectedCloseDate ? `· ${deal.expectedCloseDate}` : ''}
        </span>
      </div>
    </div>
  );
}

function StageColumn({
  stage,
  deals,
  currency,
  activeDragId,
}: {
  stage: PipelineStage;
  deals: Deal[];
  currency: string;
  activeDragId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.name });
  const stageTotal = deals.reduce((s, d) => s + (d.value || 0), 0);

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'w-72 shrink-0 flex flex-col bg-slate-50/90 dark:bg-slate-900/60 border rounded-xl p-2.5 transition-colors',
        isOver ? 'border-indigo-400 dark:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30' : 'border-slate-200 dark:border-slate-800'
      )}
    >
      <div
        className="px-2.5 py-2 mb-2.5 rounded-lg flex items-center justify-between"
        style={{ backgroundColor: `${stage.color}14` }}
      >
        <div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: stage.color }} />
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">{stage.name}</span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">{deals.length}</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums mt-0.5">
            {formatCurrency(stageTotal, currency)}
          </div>
        </div>
        <span className="text-[11px] font-medium text-slate-500 tabular-nums">{stage.probability}%</span>
      </div>

      <div className="space-y-2 flex-1 min-h-[140px]">
        {deals.map((d) => (
          <DealCard key={d.id} deal={d} currency={currency} isDragging={activeDragId === d.id} />
        ))}
      </div>
    </div>
  );
}

export function DealsPage() {
  const { user, profile } = useAuth();
  const { activeWorkspaceId, currentRole, workspace, deals, pipelines, companies, contacts, members } = useWorkspace();

  const editable = canWrite(currentRole);
  const manageable = canManage(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';
  const currency = workspace?.currency || 'BDT';

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [pipeModalOpen, setPipeModalOpen] = useState(false);
  const [newStageName, setNewStageName] = useState('');
  const [newStageProb, setNewStageProb] = useState('50');

  const [dealName, setDealName] = useState('');
  const [dealValue, setDealValue] = useState('250000');
  const [dealCompanyId, setDealCompanyId] = useState('');
  const [dealContactId, setDealContactId] = useState('');
  const [dealStage, setDealStage] = useState('');
  const [dealCloseDate, setDealCloseDate] = useState(() => new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10));
  const [dealDesc, setDealDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const activePipeline = useMemo(() => {
    if (selectedPipelineId) {
      return pipelines.find((p) => p.id === selectedPipelineId) || pipelines[0];
    }
    return pipelines.find((p) => p.isDefault) || pipelines[0];
  }, [pipelines, selectedPipelineId]);

  const stages = activePipeline?.stages || DEFAULT_PIPELINE_STAGES;

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deals.filter((d) => {
      if (activePipeline && d.pipelineId && d.pipelineId !== activePipeline.id) return false;
      if (ownerFilter !== 'all' && d.ownerId !== ownerFilter) return false;
      if (q) {
        const hay = `${d.name} ${d.companyName || ''} ${d.contactName || ''} ${d.stage}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deals, activePipeline, ownerFilter, search]);

  const forecast = useMemo(() => {
    const open = filteredDeals.filter((d) => !['won', 'lost'].includes(d.stage.toLowerCase()));
    const won = filteredDeals.filter((d) => d.stage.toLowerCase() === 'won');
    const lost = filteredDeals.filter((d) => d.stage.toLowerCase() === 'lost');
    const totalPipeline = open.reduce((s, d) => s + (d.value || 0), 0);
    const weightedPipeline = open.reduce((s, d) => s + ((d.value || 0) * (d.probability || 0)) / 100, 0);
    const wonTotal = won.reduce((s, d) => s + (d.value || 0), 0);
    const winRate = won.length + lost.length > 0 ? Math.round((won.length / (won.length + lost.length)) * 100) : 0;
    return { totalPipeline, weightedPipeline, wonTotal, winRate };
  }, [filteredDeals]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDragId(null);
    if (!editable || !activeWorkspaceId || !user) return;
    const { active, over } = event;
    if (!over) return;
    const dealId = String(active.id);
    const newStageName = String(over.id);
    const deal = deals.find((d) => d.id === dealId);
    if (!deal || deal.stage === newStageName) return;
    const stageObj = stages.find((s) => s.name === newStageName);
    const nextProb = stageObj ? stageObj.probability : deal.probability;

    try {
      await updateDealStage(activeWorkspaceId, deal, newStageName, nextProb, { uid: user.uid, name: actorName });
      toast.success(`Moved "${deal.name}" to ${newStageName}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to move deal.');
    }
  };

  const activeDraggedDeal = activeDragId ? deals.find((d) => d.id === activeDragId) : null;

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !dealName.trim()) return;
    setSaving(true);
    try {
      const comp = companies.find((c) => c.id === dealCompanyId);
      const cont = contacts.find((c) => c.id === dealContactId);
      const stageObj = stages.find((s) => s.name === dealStage) || stages[0];
      await createDeal(
        activeWorkspaceId,
        {
          name: dealName,
          companyId: comp?.id,
          companyName: comp?.name,
          contactId: cont?.id,
          contactName: cont?.fullName,
          value: Number(dealValue) || 0,
          currency,
          pipelineId: activePipeline?.id || 'default',
          stage: stageObj.name,
          probability: stageObj.probability,
          expectedCloseDate: dealCloseDate,
          ownerId: user.uid,
          ownerName: actorName,
          description: dealDesc || undefined,
        },
        { uid: user.uid, name: actorName }
      );
      setDealName('');
      setDealCompanyId('');
      setDealContactId('');
      setDealDesc('');
      setCreateOpen(false);
      toast.success('Deal created.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create deal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: 'Sales' }, { label: 'Deals' }]}
      actions={
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
          </div>
          {manageable && (
            <Button variant="outline" size="sm" onClick={() => setPipeModalOpen(true)}>
              <Settings2 className="w-3.5 h-3.5" />
              Pipeline
            </Button>
          )}
          {editable && (
            <Button
              size="sm"
              onClick={() => {
                setDealStage(stages[0]?.name || 'Lead');
                setDealCompanyId('');
                setDealContactId('');
                setCreateOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              New Deal
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Forecasting Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: 'Open Pipeline',
              val: formatCurrency(forecast.totalPipeline, currency),
              icon: Layers,
              iconClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
              valClass: 'text-slate-900 dark:text-slate-100',
            },
            {
              label: 'Weighted Forecast',
              val: formatCurrency(forecast.weightedPipeline, currency),
              icon: TrendingUp,
              iconClass: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
              valClass: 'text-sky-700 dark:text-sky-400',
            },
            {
              label: 'Closed Won',
              val: formatCurrency(forecast.wonTotal, currency),
              icon: Trophy,
              iconClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
              valClass: 'text-emerald-700 dark:text-emerald-400',
            },
            {
              label: 'Win Rate',
              val: `${forecast.winRate}%`,
              icon: Target,
              iconClass: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
              valClass: 'text-amber-700 dark:text-amber-400',
            },
          ].map((m) => (
            <div key={m.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">{m.label}</div>
                <div className={cn('text-lg font-semibold font-mono tabular-nums mt-0.5', m.valClass)}>{m.val}</div>
              </div>
              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', m.iconClass)}>
                <m.icon className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search deals..." className="pl-9" />
          </div>
          {pipelines.length > 1 && (
            <Select className="w-48 h-9 text-xs" value={activePipeline?.id || ''} onChange={(e) => setSelectedPipelineId(e.target.value)}>
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          )}
          <Select className="w-44 h-9 text-xs" value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)}>
            <option value="all">All Deal Owners</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>{m.displayName}</option>
            ))}
          </Select>
        </div>

        {viewMode === 'kanban' ? (
          <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className="flex gap-3 overflow-x-auto pb-4">
              {stages.map((stage) => (
                <StageColumn
                  key={stage.id}
                  stage={stage}
                  deals={filteredDeals.filter((d) => d.stage === stage.name)}
                  currency={currency}
                  activeDragId={activeDragId}
                />
              ))}
            </div>
            <DragOverlay>
              {activeDraggedDeal ? <DealCard deal={activeDraggedDeal} currency={currency} /> : null}
            </DragOverlay>
          </DndContext>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5">Deal</th>
                  <th className="text-left font-medium px-4 py-2.5">Company</th>
                  <th className="text-left font-medium px-4 py-2.5">Stage</th>
                  <th className="text-right font-medium px-4 py-2.5">Value</th>
                  <th className="text-right font-medium px-4 py-2.5">Probability</th>
                  <th className="text-right font-medium px-4 py-2.5">Expected Close</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {filteredDeals.map((d) => (
                  <tr key={d.id} className="h-11 hover:bg-indigo-50/40 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-2 font-medium">
                      <Link to={`/deals/${d.id}`} className="text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline">{d.name}</Link>
                    </td>
                    <td className="px-4 py-2 text-slate-600 dark:text-slate-400">{d.companyName || '—'}</td>
                    <td className="px-4 py-2"><SemanticStatus status={d.stage} /></td>
                    <td className="px-4 py-2 text-right font-mono font-medium text-emerald-700 dark:text-emerald-400">{formatCurrency(d.value, d.currency || currency)}</td>
                    <td className="px-4 py-2 text-right font-mono">{d.probability}%</td>
                    <td className="px-4 py-2 text-right text-xs text-slate-500">{d.expectedCloseDate || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Deal Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Sales Deal" maxWidth="max-w-lg">
        <form onSubmit={handleCreateDeal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Deal Name *</label>
            <Input required value={dealName} onChange={(e) => setDealName(e.target.value)} placeholder="Annual Enterprise License" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Value ({currency})</label>
              <Input type="number" min="0" required value={dealValue} onChange={(e) => setDealValue(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Stage</label>
              <Select value={dealStage} onChange={(e) => setDealStage(e.target.value)}>
                {stages.map((s) => (
                  <option key={s.id} value={s.name}>{s.name} ({s.probability}%)</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Company</label>
              <Select value={dealCompanyId} onChange={(e) => setDealCompanyId(e.target.value)}>
                <option value="">Select company...</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Primary Contact</label>
              <Select value={dealContactId} onChange={(e) => setDealContactId(e.target.value)}>
                <option value="">Select contact...</option>
                {contacts.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </Select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Expected Close Date</label>
            <Input type="date" value={dealCloseDate} onChange={(e) => setDealCloseDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <Textarea rows={2} value={dealDesc} onChange={(e) => setDealDesc(e.target.value)} placeholder="Deal scope and notes..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Creating...' : 'Create Deal'}</Button>
          </div>
        </form>
      </Modal>

      {/* Pipeline Customization Modal */}
      <Modal open={pipeModalOpen} onClose={() => setPipeModalOpen(false)} title="Customize Pipeline Stages" maxWidth="max-w-lg">
        <div className="space-y-4">
          <div className="space-y-2">
            {stages.map((st, idx) => (
              <div key={st.id} className="flex items-center justify-between gap-2 p-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                <span className="font-medium flex-1">{st.name}</span>
                <span className="font-mono text-slate-500">{st.probability}%</span>
                {stages.length > 2 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!activeWorkspaceId || !activePipeline) return;
                      try {
                        const next = stages.filter((_, i) => i !== idx);
                        await updatePipeline(activeWorkspaceId, activePipeline.id, { stages: next });
                        toast.success('Stage removed.');
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : 'Failed to remove pipeline stage.');
                      }
                    }}
                    className="text-red-500 px-2 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activeWorkspaceId || !user || !newStageName.trim()) return;
              const trimmedStage = newStageName.trim();
              if (stages.some((s) => s.name.toLowerCase() === trimmedStage.toLowerCase())) {
                toast.error('A stage with that name already exists.');
                return;
              }
              const nextStage: PipelineStage = {
                id: generateId('stg'),
                name: trimmedStage,
                probability: Math.min(100, Math.max(0, Number(newStageProb) || 50)),
                color: '#0ea5e9',
              };
              try {
                if (activePipeline) {
                  await updatePipeline(activeWorkspaceId, activePipeline.id, {
                    stages: [...stages, nextStage],
                  });
                } else {
                  await createPipeline(
                    activeWorkspaceId,
                    { name: 'Sales Pipeline', stages: [...DEFAULT_PIPELINE_STAGES, nextStage], isDefault: true },
                    { uid: user.uid, name: actorName }
                  );
                }
                setNewStageName('');
                toast.success('Pipeline stage added.');
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Failed to add pipeline stage.');
              }
            }}
            className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
          >
            <Input
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              placeholder="New stage name..."
              className="h-8 text-xs flex-1"
            />
            <Input
              type="number"
              min="0"
              max="100"
              value={newStageProb}
              onChange={(e) => setNewStageProb(e.target.value)}
              className="h-8 text-xs w-20"
            />
            <Button type="submit" size="sm">Add Stage</Button>
          </form>
        </div>
      </Modal>
    </AppShell>
  );
}
