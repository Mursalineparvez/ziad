import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Copy, Edit3, List as ListIcon, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button, ConfirmDialog, EmptyState, Input, Modal, Select, Textarea } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canManage, canWrite, formatShortDate } from '@/src/lib/utils';
import { createCrmList, deleteCrmList, duplicateCrmList, updateCrmList } from '@/src/services/crmService';
import type { CrmList } from '@/src/types/crm';

export function ListsPage() {
  const { user } = useAuth();
  const { activeWorkspaceId, currentRole, lists, listRecords } = useWorkspace();
  const navigate = useNavigate();

  const editable = canWrite(currentRole);
  const manageable = canManage(currentRole);

  const [modalOpen, setModalOpen] = useState(false);
  const [renaming, setRenaming] = useState<CrmList | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CrmList | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [objectType, setObjectType] = useState<CrmList['objectType']>('custom');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !name.trim()) return;
    setSaving(true);
    try {
      if (renaming) {
        await updateCrmList(activeWorkspaceId, renaming.id, { name, description: desc || undefined });
        toast.success('List updated.');
        setModalOpen(false);
      } else {
        const created = await createCrmList(
          activeWorkspaceId,
          {
            name,
            description: desc || undefined,
            objectType,
            columns: [
              { id: 'col_stage', key: 'stage', label: 'Stage', type: 'single_select', width: 150, options: ['Backlog', 'In Progress', 'Approved', 'Done'] },
              { id: 'col_owner', key: 'owner', label: 'Owner', type: 'person', width: 160 },
              { id: 'col_company', key: 'company', label: 'Company', type: 'company', width: 170 },
              { id: 'col_value', key: 'amount', label: 'Value', type: 'currency', width: 130 },
              { id: 'col_due', key: 'dueDate', label: 'Target Date', type: 'date', width: 140 },
              { id: 'col_check', key: 'verified', label: 'Verified', type: 'checkbox', width: 110 },
            ],
          },
          { uid: user.uid }
        );
        toast.success(`List "${created.name}" created.`);
        setModalOpen(false);
        navigate(`/lists/${created.id}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save list.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: 'CRM' }, { label: 'Lists' }]}
      actions={
        editable ? (
          <Button
            size="sm"
            onClick={() => {
              setRenaming(null);
              setName('');
              setDesc('');
              setObjectType('custom');
              setModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            New List
          </Button>
        ) : undefined
      }
    >
      <div className="max-w-[1380px] mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Custom Lists & Databases</h1>
          <p className="text-sm text-slate-500 mt-1">
            Build spreadsheet-style custom databases with flexible field types, inline editing, and shared views.
          </p>
        </div>

        {lists.length === 0 ? (
          <EmptyState
            title="No custom lists yet"
            description="Create a flexible list to track strategic accounts, fundraising pipelines, onboarding cohorts, or partner directories."
            action={
              editable ? (
                <Button
                  onClick={() => {
                    setRenaming(null);
                    setName('');
                    setDesc('');
                    setModalOpen(true);
                  }}
                >
                  <Plus className="w-4 h-4" />
                  Create First List
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lists.map((l, idx) => {
              const count = listRecords.filter((r) => r.listId === l.id).length;
              const listTones = [
                'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
                'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
                'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
                'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
                'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
              ];
              const toneClass = listTones[idx % listTones.length];
              return (
                <div
                  key={l.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-xs transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/lists/${l.id}`} className="flex items-center gap-2.5 group">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${toneClass}`}>
                          <ListIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:underline">
                            {l.name}
                          </h3>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {count} records · {l.columns.length} columns
                          </div>
                        </div>
                      </Link>
                    </div>
                    {l.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 line-clamp-2">{l.description}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                    <span>Updated {formatShortDate(l.updatedAt)}</span>
                    <div className="flex items-center gap-1">
                      {editable && (
                        <>
                          <button
                            type="button"
                            title="Rename"
                            onClick={() => {
                              setRenaming(l);
                              setName(l.name);
                              setDesc(l.description || '');
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={async () => {
                              if (!activeWorkspaceId || !user) return;
                              try {
                                await duplicateCrmList(activeWorkspaceId, l, { uid: user.uid });
                                toast.success(`Duplicated "${l.name}"`);
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : 'Failed to duplicate list.');
                              }
                            }}
                            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      {manageable && (
                        <button
                          type="button"
                          title="Delete"
                          onClick={() => setDeleteTarget(l)}
                          className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={renaming ? 'Rename List' : 'Create Custom List'} maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">List Name *</label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Enterprise Expansion Accounts" />
          </div>
          {!renaming && (
            <div>
              <label className="block text-xs font-medium mb-1">Base Object</label>
              <Select value={objectType} onChange={(e) => setObjectType(e.target.value as CrmList['objectType'])}>
                <option value="custom">Custom Database</option>
                <option value="contacts">Contacts Collection</option>
                <option value="companies">Companies Collection</option>
                <option value="deals">Deals Collection</option>
              </Select>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <Textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What this list tracks..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : renaming ? 'Save' : 'Create List'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete List"
        description={`Delete "${deleteTarget?.name}" permanently?`}
        confirmLabel="Delete List"
        onConfirm={async () => {
          if (activeWorkspaceId && deleteTarget) {
            try {
              await deleteCrmList(activeWorkspaceId, deleteTarget.id);
              toast.success('List deleted.');
              setDeleteTarget(null);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to delete list.');
            }
          }
        }}
      />
    </AppShell>
  );
}
