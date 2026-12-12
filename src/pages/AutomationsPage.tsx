import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowRight,
  Play,
  Plus,
  Power,
  Trash2,
  Workflow,
  X,
} from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  SemanticStatus,
} from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import {
  createAutomation,
  deleteAutomation,
  evaluateAndRunAutomations,
  updateAutomation,
} from '@/src/services/crmService';
import { canManage, canWrite, formatRelativeTime, getFriendlyErrorMessage } from '@/src/lib/utils';
import type {
  Automation,
  AutomationAction,
  AutomationCondition,
  AutomationTrigger,
} from '@/src/types/crm';

const TRIGGER_LABELS: Record<AutomationTrigger, string> = {
  contact_created: 'When a Contact is created',
  company_created: 'When a Company is created',
  deal_created: 'When a Deal is created',
  deal_stage_changed: 'When a Deal stage changes',
  task_completed: 'When a Task is completed',
};

const ACTION_LABELS: Record<AutomationAction['type'], string> = {
  create_task: 'Create Follow-Up Task',
  update_record: 'Update Deal Source',
  assign_owner: 'Assign Record Owner',
  add_tag: 'Add Tag to Record',
  create_activity: 'Log Timeline Activity',
  send_notification: 'Send Workspace Notification',
};

export function AutomationsPage() {
  const { user, profile } = useAuth();
  const { workspace, activeWorkspaceId, currentRole, automations, automationLogs, members, deals, contacts, companies } =
    useWorkspace();

  const [tab, setTab] = useState<'rules' | 'logs'>('rules');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Automation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Automation | null>(null);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);

  // Builder form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState<AutomationTrigger>('deal_created');
  const [enabled, setEnabled] = useState(true);
  const [conditions, setConditions] = useState<AutomationCondition[]>([]);
  const [actions, setActions] = useState<AutomationAction[]>([
    { type: 'create_task', params: { title: 'Follow up with stakeholder', priority: 'high' } },
  ]);

  const editable = canWrite(currentRole);
  const manager = canManage(currentRole);
  const actorName = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'User';

  const stats = useMemo(() => {
    const active = automations.filter((a) => a.enabled).length;
    const totalRuns = automations.reduce((s, a) => s + (a.runCount || 0), 0);
    const errors = automationLogs.filter((l) => l.status === 'error').length;
    return { total: automations.length, active, totalRuns, errors };
  }, [automations, automationLogs]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setTrigger('deal_created');
    setEnabled(true);
    setConditions([{ field: 'value', operator: 'gt', value: '25000' }]);
    setActions([{ type: 'create_task', params: { title: 'Schedule Executive Review', priority: 'high' } }]);
    setModalOpen(true);
  };

  const openEdit = (rule: Automation) => {
    setEditing(rule);
    setName(rule.name);
    setDescription(rule.description || '');
    setTrigger(rule.trigger);
    setEnabled(rule.enabled);
    setConditions(rule.conditions || []);
    setActions(rule.actions.length > 0 ? rule.actions : [{ type: 'create_activity', params: { title: 'Rule triggered' } }]);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !name.trim() || actions.length === 0) return;
    setSaving(true);
    try {
      if (editing) {
        await updateAutomation(
          activeWorkspaceId,
          editing.id,
          { name, description, trigger, enabled, conditions, actions },
          { uid: user.uid }
        );
        toast.success('Automation updated.');
      } else {
        await createAutomation(
          activeWorkspaceId,
          { name, description, trigger, enabled, conditions, actions },
          { uid: user.uid }
        );
        toast.success('Automation created.');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save automation.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (rule: Automation) => {
    if (!activeWorkspaceId || !user || !editable) return;
    try {
      await updateAutomation(activeWorkspaceId, rule.id, { enabled: !rule.enabled }, { uid: user.uid });
      toast.success(rule.enabled ? 'Automation paused.' : 'Automation enabled.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update automation.');
    }
  };

  const handleTestRun = async (rule: Automation) => {
    if (!activeWorkspaceId || !user) return;
    if (!rule.enabled) {
      toast.info('Enable this workflow before running a test execution.');
      return;
    }
    setTestingId(rule.id);
    try {
      let samplePayload: Record<string, unknown> = {
        id: deals[0]?.id || contacts[0]?.id || companies[0]?.id || 'sample_1',
        name: deals[0]?.name || 'Enterprise Renewal',
        fullName: contacts[0]?.fullName || 'Sample Contact',
        stage: deals[0]?.stage || 'Negotiation',
        value: Math.max(deals[0]?.value || 60000, 60000),
        status: 'active',
        tags: [],
      };
      if (rule.trigger === 'contact_created' && contacts[0]) {
        samplePayload = { ...contacts[0] };
      } else if (rule.trigger === 'company_created' && companies[0]) {
        samplePayload = { ...companies[0] };
      } else if (rule.trigger.startsWith('deal_') && deals[0]) {
        samplePayload = { ...deals[0] };
      }
      await evaluateAndRunAutomations(activeWorkspaceId, rule.trigger, samplePayload, {
        uid: user.uid,
        name: actorName,
      });
      toast.success(`Triggered "${rule.trigger}" rules. Check Execution History for details.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Test run failed.');
    } finally {
      setTestingId(null);
    }
  };

  const updateActionParams = (index: number, patch: Record<string, string>) => {
    setActions((prev) =>
      prev.map((a, idx) => (idx === index ? { ...a, params: { ...a.params, ...patch } } : a))
    );
  };

  return (
    <AppShell
      breadcrumbs={[{ label: workspace?.name || 'Workspace', to: '/dashboard' }, { label: 'Automations' }]}
      actions={
        editable ? (
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            New Automation
          </Button>
        ) : undefined
      }
    >
      <div className="max-w-[1300px] mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Workflow Automations
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Automate follow-up tasks, owner assignment, notifications, and timeline activities on real CRM events.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                tab === 'rules'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Rules ({automations.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('logs')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                tab === 'logs'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Execution History ({automationLogs.length})
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-500">Total Workflows</div>
            <div className="text-2xl font-semibold font-mono tabular-nums mt-1 text-indigo-700 dark:text-indigo-400">{stats.total}</div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-500">Active Workflows</div>
            <div className="text-2xl font-semibold font-mono tabular-nums mt-1 text-emerald-700 dark:text-emerald-400">{stats.active}</div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-500">Total Executions</div>
            <div className="text-2xl font-semibold font-mono tabular-nums mt-1 text-sky-700 dark:text-sky-400">{stats.totalRuns}</div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-500">Errors Logged</div>
            <div className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${stats.errors > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'}`}>{stats.errors}</div>
          </div>
        </div>

        {tab === 'rules' ? (
          automations.length === 0 ? (
            <EmptyState
              title="No workflow automations yet"
              description="Create trigger-condition-action rules to automate tasks, tags, notifications, and record updates."
              action={
                editable ? (
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="w-3.5 h-3.5" />
                    Create Automation
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              {automations.map((rule) => (
                <div
                  key={rule.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                          <Workflow className="w-4 h-4" />
                        </div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {rule.name}
                        </h2>
                        <SemanticStatus status={rule.enabled ? 'active' : 'inactive'} />
                      </div>
                      {rule.description && (
                        <p className="text-sm text-slate-500 dark:text-slate-400">{rule.description}</p>
                      )}
                      <div className="text-xs text-slate-500 tabular-nums">
                        {rule.runCount || 0} runs
                        {rule.lastRunAt ? ` · Last run ${formatRelativeTime(rule.lastRunAt)}` : ''}
                      </div>
                    </div>

                    {editable && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleTestRun(rule)}
                          disabled={testingId === rule.id}
                        >
                          <Play className="w-3.5 h-3.5" />
                          {testingId === rule.id ? 'Running...' : 'Test Run'}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleToggle(rule)}>
                          <Power className="w-3.5 h-3.5" />
                          {rule.enabled ? 'Pause' : 'Enable'}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openEdit(rule)}>
                          Edit
                        </Button>
                        {manager && (
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(rule)}>
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Visual Trigger -> Conditions -> Actions Pipeline */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                    <div className="p-3.5 rounded-lg bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200/80 dark:border-sky-900/60">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                        1. Trigger
                      </div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
                        {TRIGGER_LABELS[rule.trigger]}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/60">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
                        <ArrowRight className="w-3 h-3" />
                        2. Conditions ({rule.conditions.length})
                      </div>
                      {rule.conditions.length === 0 ? (
                        <div className="text-xs text-slate-500 mt-1">Runs on every matching trigger</div>
                      ) : (
                        <ul className="mt-1 space-y-1 text-xs text-slate-700 dark:text-slate-300 font-mono">
                          {rule.conditions.map((c, i) => (
                            <li key={i}>
                              {c.field} {c.operator.replace('_', ' ')} "{c.value}"
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="p-3.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/60">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                        <ArrowRight className="w-3 h-3" />
                        3. Actions ({rule.actions.length})
                      </div>
                      <ul className="mt-1 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                        {rule.actions.map((a, i) => (
                          <li key={i} className="font-medium">
                            {ACTION_LABELS[a.type]}
                            {a.params?.title ? `: ${a.params.title}` : a.params?.tag ? `: #${a.params.tag}` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {automationLogs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No automation runs logged yet. Create a record or click Test Run on an active rule.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-5 py-2.5">Workflow</th>
                      <th className="text-left font-medium px-5 py-2.5">Trigger</th>
                      <th className="text-left font-medium px-5 py-2.5">Status</th>
                      <th className="text-left font-medium px-5 py-2.5">Summary / Error</th>
                      <th className="text-right font-medium px-5 py-2.5">When</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {automationLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                          {log.automationName}
                        </td>
                        <td className="px-5 py-3 text-xs font-mono text-slate-600 dark:text-slate-400">
                          {log.triggerEvent}
                        </td>
                        <td className="px-5 py-3">
                          <SemanticStatus status={log.status === 'skipped' ? 'inactive' : log.status} />
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">
                          <div>{log.summary}</div>
                          {log.errorMessage && (
                            <div className="text-red-600 dark:text-red-400 mt-0.5">{log.errorMessage}</div>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-slate-500 whitespace-nowrap">
                          {formatRelativeTime(log.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Visual Automation Builder Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Workflow Automation' : 'New Workflow Automation'}
        description="Configure trigger events, matching conditions, and automated actions."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Workflow Name
              </label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enterprise Deal Security Review"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Description
              </label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description for teammates..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                1. Trigger Event
              </label>
              <Select value={trigger} onChange={(e) => setTrigger(e.target.value as AutomationTrigger)}>
                {Object.entries(TRIGGER_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-end pb-1.5">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300"
                />
                <span>Workflow Enabled</span>
              </label>
            </div>
          </div>

          {/* Conditions */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                2. Conditions (All must match)
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConditions((c) => [...c, { field: 'stage', operator: 'equals', value: 'Negotiation' }])}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Condition
              </Button>
            </div>
            {conditions.length === 0 && (
              <p className="text-xs text-slate-500">No conditions configured — runs on every trigger event.</p>
            )}
            {conditions.map((cond, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <Input
                  className="col-span-4"
                  value={cond.field}
                  onChange={(e) =>
                    setConditions((prev) => prev.map((c, i) => (i === idx ? { ...c, field: e.target.value } : c)))
                  }
                  placeholder="Field (e.g. value, stage, status)"
                />
                <Select
                  className="col-span-3"
                  value={cond.operator}
                  onChange={(e) =>
                    setConditions((prev) =>
                      prev.map((c, i) =>
                        i === idx ? { ...c, operator: e.target.value as AutomationCondition['operator'] } : c
                      )
                    )
                  }
                >
                  <option value="equals">equals</option>
                  <option value="not_equals">not equals</option>
                  <option value="contains">contains</option>
                  <option value="gt">greater than</option>
                  <option value="lt">less than</option>
                </Select>
                <Input
                  className="col-span-4"
                  value={cond.value}
                  onChange={(e) =>
                    setConditions((prev) => prev.map((c, i) => (i === idx ? { ...c, value: e.target.value } : c)))
                  }
                  placeholder="Value"
                />
                <button
                  type="button"
                  onClick={() => setConditions((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                3. Actions
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setActions((a) => [...a, { type: 'create_activity', params: { title: 'Workflow executed' } }])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                Add Action
              </Button>
            </div>
            {actions.map((act, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <Select
                    value={act.type}
                    onChange={(e) => {
                      const nextType = e.target.value as AutomationAction['type'];
                      setActions((prev) =>
                        prev.map((item, i) => (i === idx ? { type: nextType, params: {} } : item))
                      );
                    }}
                  >
                    {Object.entries(ACTION_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </Select>
                  {actions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setActions((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {act.type === 'create_task' && (
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      className="col-span-2"
                      value={act.params.title || ''}
                      onChange={(e) => updateActionParams(idx, { title: e.target.value })}
                      placeholder="Task title..."
                    />
                    <Select
                      value={act.params.priority || 'medium'}
                      onChange={(e) => updateActionParams(idx, { priority: e.target.value })}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </Select>
                  </div>
                )}

                {act.type === 'create_activity' && (
                  <Input
                    value={act.params.title || ''}
                    onChange={(e) => updateActionParams(idx, { title: e.target.value })}
                    placeholder="Timeline activity summary..."
                  />
                )}

                {act.type === 'add_tag' && (
                  <Input
                    value={act.params.tag || ''}
                    onChange={(e) => updateActionParams(idx, { tag: e.target.value })}
                    placeholder="Tag name (e.g. enterprise, vip)"
                  />
                )}

                {act.type === 'send_notification' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={act.params.title || ''}
                      onChange={(e) => updateActionParams(idx, { title: e.target.value })}
                      placeholder="Notification title"
                    />
                    <Input
                      value={act.params.message || ''}
                      onChange={(e) => updateActionParams(idx, { message: e.target.value })}
                      placeholder="Notification message"
                    />
                  </div>
                )}

                {act.type === 'update_record' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input value="source" disabled />
                    <Input
                      value={act.params.value || ''}
                      onChange={(e) => updateActionParams(idx, { field: 'source', value: e.target.value })}
                      placeholder="New deal source value"
                    />
                  </div>
                )}

                {act.type === 'assign_owner' && (
                  <Select
                    value={act.params.ownerId || ''}
                    onChange={(e) => {
                      const mem = members.find((m) => m.userId === e.target.value);
                      updateActionParams(idx, {
                        ownerId: e.target.value,
                        ownerName: mem?.displayName || '',
                      });
                    }}
                  >
                    <option value="">Select owner...</option>
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.displayName} ({m.role})
                      </option>
                    ))}
                  </Select>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Automation'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Automation"
        description={`Delete workflow "${deleteTarget?.name}"? Existing execution logs will be preserved.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (activeWorkspaceId && deleteTarget) {
            try {
              await deleteAutomation(activeWorkspaceId, deleteTarget.id);
              toast.success('Automation deleted.');
              setDeleteTarget(null);
            } catch (err) {
              toast.error(getFriendlyErrorMessage(err, 'Failed to delete automation.'));
            }
          }
        }}
      />
    </AppShell>
  );
}
