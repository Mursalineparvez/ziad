import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowLeftRight,
  Columns,
  Download,
  EyeOff,
  Filter,
  Layers,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button, EmptyState, Input, Modal, Select } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canWrite, exportToCsv, formatCurrency, generateId } from '@/src/lib/utils';
import {
  createListRecord,
  deleteListRecord,
  saveView,
  updateCrmList,
  updateListRecord,
} from '@/src/services/crmService';
import type { FieldType, ListColumn, ListRecord, ViewFilterRule } from '@/src/types/crm';

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'number', label: 'Number' },
  { value: 'currency', label: 'Currency' },
  { value: 'date', label: 'Date' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'url', label: 'URL' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'single_select', label: 'Single Select' },
  { value: 'multi_select', label: 'Multi Select' },
  { value: 'person', label: 'Person' },
  { value: 'company', label: 'Company' },
  { value: 'relation', label: 'Relation' },
];

export function ListDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const {
    activeWorkspaceId,
    currentRole,
    workspace,
    lists,
    listRecords,
    savedViews,
    members,
    companies,
    contacts,
    deals,
  } = useWorkspace();

  const list = useMemo(() => lists.find((l) => l.id === id), [lists, id]);
  const records = useMemo(() => listRecords.filter((r) => r.listId === id), [listRecords, id]);
  const listViews = useMemo(() => savedViews.filter((v) => v.scope === 'list' && v.listId === id), [savedViews, id]);

  const editable = canWrite(currentRole);

  const [newRowTitle, setNewRowTitle] = useState('');
  const [sortCol, setSortCol] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [groupBy, setGroupBy] = useState<string>('');
  const [filters, setFilters] = useState<ViewFilterRule[]>([]);
  const [filterLogic, setFilterLogic] = useState<'AND' | 'OR'>('AND');
  const [activeViewId, setActiveViewId] = useState<string>('');

  const [colModalOpen, setColModalOpen] = useState(false);
  const [addColOpen, setAddColOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [saveViewOpen, setSaveViewOpen] = useState(false);
  const [viewName, setViewName] = useState('');
  const [viewShared, setViewShared] = useState(true);

  const [newColLabel, setNewColLabel] = useState('');
  const [newColType, setNewColType] = useState<FieldType>('text');
  const [newColOptions, setNewColOptions] = useState('Option A, Option B, Option C');

  const [editingCell, setEditingCell] = useState<{ recId: string; colKey: string } | null>(null);
  const [cellDraft, setCellDraft] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const visibleColumns = useMemo(() => (list ? list.columns.filter((c) => !c.hidden) : []), [list]);

  const filteredRecords = useMemo(() => {
    const base = records.filter((rec) => {
      if (filters.length === 0) return true;
      const evalRule = (r: ViewFilterRule) => {
        const rawVal = r.field === 'title' ? rec.title : rec.values?.[r.field];
        const str = String(rawVal ?? '').toLowerCase();
        const target = r.value.toLowerCase();
        if (r.operator === 'contains') return str.includes(target);
        if (r.operator === 'equals') return str === target;
        if (r.operator === 'not_equals') return str !== target;
        if (r.operator === 'gt') return Number(rawVal || 0) > Number(r.value || 0);
        if (r.operator === 'lt') return Number(rawVal || 0) < Number(r.value || 0);
        return true;
      };
      return filterLogic === 'AND' ? filters.every(evalRule) : filters.some(evalRule);
    });

    if (!sortCol) return base;
    return [...base].sort((a, b) => {
      const av = sortCol === 'title' ? a.title : a.values?.[sortCol];
      const bv = sortCol === 'title' ? b.title : b.values?.[sortCol];
      const dir = sortDir === 'asc' ? 1 : -1;
      return String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true }) * dir;
    });
  }, [records, filters, filterLogic, sortCol, sortDir]);

  const groupedRecords = useMemo(() => {
    if (!groupBy) return [{ group: '', items: filteredRecords }];
    const map = new Map<string, ListRecord[]>();
    filteredRecords.forEach((r) => {
      const val = String(r.values?.[groupBy] ?? 'Unassigned') || 'Unassigned';
      const arr = map.get(val) || [];
      arr.push(r);
      map.set(val, arr);
    });
    return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
  }, [filteredRecords, groupBy]);

  if (!list) {
    return (
      <AppShell breadcrumbs={[{ label: 'Lists', to: '/lists' }, { label: 'Not Found' }]}>
        <EmptyState
          title="List not found"
          description="This list may have been removed."
          action={<Link to="/lists"><Button variant="outline">Back to Lists</Button></Link>}
        />
      </AppShell>
    );
  }

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !newRowTitle.trim() || saving) return;
    setSaving(true);
    try {
      await createListRecord(
        activeWorkspaceId,
        { listId: list.id, title: newRowTitle, values: {} },
        { uid: user.uid }
      );
      setNewRowTitle('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add record.');
    } finally {
      setSaving(false);
    }
  };

  const commitCellEdit = async (rec: ListRecord, colKey: string, nextValue: unknown) => {
    if (!activeWorkspaceId || !user) return;
    setEditingCell(null);
    try {
      if (colKey === 'title') {
        const titleStr = String(nextValue || '').trim();
        if (!titleStr || titleStr === rec.title) return;
        await updateListRecord(activeWorkspaceId, rec.id, { title: titleStr }, { uid: user.uid });
        return;
      }
      const nextValues = { ...(rec.values || {}), [colKey]: nextValue };
      await updateListRecord(activeWorkspaceId, rec.id, { values: nextValues }, { uid: user.uid });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update record cell.');
    }
  };

  const updateColumns = async (nextCols: ListColumn[]) => {
    if (!activeWorkspaceId) return;
    try {
      await updateCrmList(activeWorkspaceId, list.id, { columns: nextCols });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update list columns.');
    }
  };

  const moveColumn = async (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= list.columns.length) return;
    const next = [...list.columns];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    await updateColumns(next);
  };

  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColLabel.trim() || saving) return;
    const baseKey =
      newColLabel
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || `col_${Date.now()}`;
    let key = baseKey;
    let suffix = 2;
    while (list.columns.some((c) => c.key === key)) {
      key = `${baseKey}_${suffix++}`;
    }
    const options =
      newColType === 'single_select' || newColType === 'multi_select'
        ? newColOptions.split(',').map((o) => o.trim()).filter(Boolean)
        : undefined;
    const newCol: ListColumn = {
      id: generateId('col'),
      key,
      label: newColLabel.trim(),
      type: newColType,
      width: 160,
      options,
    };
    setSaving(true);
    try {
      await updateColumns([...list.columns, newCol]);
      setNewColLabel('');
      setAddColOpen(false);
      toast.success(`Added column "${newCol.label}".`);
    } finally {
      setSaving(false);
    }
  };

  const applyView = (viewId: string) => {
    setActiveViewId(viewId);
    const v = listViews.find((sv) => sv.id === viewId);
    if (!v) return;
    setFilters(v.filters || []);
    setFilterLogic(v.filterLogic || 'AND');
    setSortCol(v.sortField || '');
    setSortDir(v.sortDirection || 'asc');
    setGroupBy(v.groupBy || '');
    toast.success(`Loaded view "${v.name}"`);
  };

  return (
    <AppShell
      breadcrumbs={[{ label: 'Lists', to: '/lists' }, { label: list.name }]}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setFilterModalOpen(true)}>
            <Filter className="w-3.5 h-3.5" />
            Filter {filters.length > 0 ? `(${filters.length})` : ''}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setColModalOpen(true)}>
            <Columns className="w-3.5 h-3.5" />
            Columns
          </Button>
          {editable && (
            <Button variant="outline" size="sm" onClick={() => setSaveViewOpen(true)}>
              <Share2 className="w-3.5 h-3.5" />
              Save View
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToCsv(
                `${list.name.toLowerCase().replace(/\s+/g, '-')}.csv`,
                filteredRecords.map((r) => ({ Title: r.title, ...r.values }))
              )
            }
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </Button>
        </div>
      }
    >
      <div className="max-w-full space-y-4">
        {/* Header & View Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/lists" className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{list.name}</h1>
              <p className="text-xs text-slate-500">
                {filteredRecords.length} records · Click any cell to edit inline
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {listViews.length > 0 && (
              <Select className="w-44 h-8 text-xs" value={activeViewId} onChange={(e) => applyView(e.target.value)}>
                <option value="">Default View</option>
                {listViews.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} {v.isShared ? '(Shared)' : '(Private)'}
                  </option>
                ))}
              </Select>
            )}
            <div className="flex items-center gap-1.5 text-xs">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <Select className="w-40 h-8 text-xs" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
                <option value="">No Grouping</option>
                {visibleColumns.map((col) => (
                  <option key={col.id} value={col.key}>
                    Group by {col.label}
                  </option>
                ))}
              </Select>
            </div>
            {editable && (
              <Button size="sm" variant="outline" onClick={() => setAddColOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                Add Attribute
              </Button>
            )}
          </div>
        </div>

        {/* Quick Row Creation Bar */}
        {editable && (
          <form onSubmit={handleAddRecord} className="flex items-center gap-2 max-w-md">
            <Input
              value={newRowTitle}
              onChange={(e) => setNewRowTitle(e.target.value)}
              placeholder="+ Add new record row..."
              className="h-8 text-xs"
            />
            <Button type="submit" size="sm" disabled={!newRowTitle.trim()}>
              Add Row
            </Button>
          </form>
        )}

        {/* Spreadsheet Grid */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="text-left font-medium px-3 py-2.5 border-r border-slate-200 dark:border-slate-800 min-w-[220px]">
                  <button
                    type="button"
                    onClick={() => {
                      if (sortCol === 'title') setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                      else {
                        setSortCol('title');
                        setSortDir('asc');
                      }
                    }}
                    className="cursor-pointer hover:text-slate-900"
                  >
                    Record Name {sortCol === 'title' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                </th>
                {visibleColumns.map((col) => (
                  <th
                    key={col.id}
                    style={{ minWidth: `${col.width || 150}px` }}
                    className="text-left font-medium px-3 py-2.5 border-r border-slate-200 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (sortCol === col.key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                        else {
                          setSortCol(col.key);
                          setSortDir('asc');
                        }
                      }}
                      className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900"
                    >
                      <span>{col.label}</span>
                      <span className="text-[10px] text-slate-400">({col.type.replace('_', ' ')})</span>
                      {sortCol === col.key ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                ))}
                <th className="w-12 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {groupedRecords.map((grp) => (
                <React.Fragment key={grp.group || 'all'}>
                  {grp.group && (
                    <tr className="bg-slate-50/70 dark:bg-slate-800/40">
                      <td colSpan={visibleColumns.length + 2} className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {grp.group} ({grp.items.length})
                      </td>
                    </tr>
                  )}
                  {grp.items.map((rec) => (
                    <tr key={rec.id} className="h-10 hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      {/* Primary Title Cell */}
                      <td className="px-3 py-1.5 border-r border-slate-100 dark:border-slate-800 font-medium">
                        {editingCell?.recId === rec.id && editingCell?.colKey === 'title' ? (
                          <Input
                            autoFocus
                            className="h-7 text-xs"
                            value={cellDraft}
                            onChange={(e) => setCellDraft(e.target.value)}
                            onBlur={() => commitCellEdit(rec, 'title', cellDraft)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitCellEdit(rec, 'title', cellDraft);
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                          />
                        ) : (
                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => {
                              setEditingCell({ recId: rec.id, colKey: 'title' });
                              setCellDraft(rec.title);
                            }}
                            className="w-full text-left truncate cursor-text"
                          >
                            {rec.title}
                          </button>
                        )}
                      </td>

                      {/* Dynamic Attribute Cells */}
                      {visibleColumns.map((col) => {
                        const val = rec.values?.[col.key];
                        const isEditing = editingCell?.recId === rec.id && editingCell?.colKey === col.key;

                        return (
                          <td
                            key={col.id}
                            className="px-3 py-1.5 border-r border-slate-100 dark:border-slate-800 text-xs tabular-nums"
                          >
                            {col.type === 'checkbox' ? (
                              <input
                                type="checkbox"
                                disabled={!editable}
                                checked={Boolean(val)}
                                onChange={(e) => commitCellEdit(rec, col.key, e.target.checked)}
                              />
                            ) : col.type === 'single_select' ? (
                              <Select
                                disabled={!editable}
                                className="h-7 text-xs border-transparent bg-transparent hover:border-slate-200 dark:hover:border-slate-700"
                                value={String(val ?? '')}
                                onChange={(e) => commitCellEdit(rec, col.key, e.target.value)}
                              >
                                <option value="">—</option>
                                {(col.options || []).map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </Select>
                            ) : col.type === 'person' ? (
                              <Select
                                disabled={!editable}
                                className="h-7 text-xs border-transparent bg-transparent hover:border-slate-200 dark:hover:border-slate-700"
                                value={String(val ?? '')}
                                onChange={(e) => commitCellEdit(rec, col.key, e.target.value)}
                              >
                                <option value="">—</option>
                                {members.map((m) => (
                                  <option key={m.userId} value={m.displayName}>{m.displayName}</option>
                                ))}
                              </Select>
                            ) : col.type === 'company' ? (
                              <Select
                                disabled={!editable}
                                className="h-7 text-xs border-transparent bg-transparent hover:border-slate-200 dark:hover:border-slate-700"
                                value={String(val ?? '')}
                                onChange={(e) => commitCellEdit(rec, col.key, e.target.value)}
                              >
                                <option value="">—</option>
                                {companies.map((c) => (
                                  <option key={c.id} value={c.name}>{c.name}</option>
                                ))}
                              </Select>
                            ) : col.type === 'relation' ? (
                              <Select
                                disabled={!editable}
                                className="h-7 text-xs border-transparent bg-transparent hover:border-slate-200 dark:hover:border-slate-700"
                                value={String(val ?? '')}
                                onChange={(e) => commitCellEdit(rec, col.key, e.target.value)}
                              >
                                <option value="">Link record...</option>
                                {contacts.map((c) => (
                                  <option key={c.id} value={`Contact: ${c.fullName}`}>Contact: {c.fullName}</option>
                                ))}
                                {deals.map((d) => (
                                  <option key={d.id} value={`Deal: ${d.name}`}>Deal: {d.name}</option>
                                ))}
                              </Select>
                            ) : isEditing ? (
                              <Input
                                autoFocus
                                type={
                                  col.type === 'number' || col.type === 'currency'
                                    ? 'number'
                                    : col.type === 'date'
                                    ? 'date'
                                    : col.type === 'email'
                                    ? 'email'
                                    : col.type === 'url'
                                    ? 'url'
                                    : 'text'
                                }
                                className="h-7 text-xs"
                                value={cellDraft}
                                onChange={(e) => setCellDraft(e.target.value)}
                                onBlur={() =>
                                  commitCellEdit(
                                    rec,
                                    col.key,
                                    col.type === 'number' || col.type === 'currency'
                                      ? Number(cellDraft || 0)
                                      : col.type === 'multi_select'
                                      ? cellDraft.split(',').map((s) => s.trim()).filter(Boolean)
                                      : cellDraft
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                  if (e.key === 'Escape') setEditingCell(null);
                                }}
                              />
                            ) : (
                              <button
                                type="button"
                                disabled={!editable}
                                onClick={() => {
                                  setEditingCell({ recId: rec.id, colKey: col.key });
                                  setCellDraft(Array.isArray(val) ? val.join(', ') : String(val ?? ''));
                                }}
                                className="w-full text-left truncate min-h-[20px] cursor-text text-slate-700 dark:text-slate-300"
                              >
                                {col.type === 'currency' && val !== undefined && val !== ''
                                  ? formatCurrency(Number(val), workspace?.currency)
                                  : Array.isArray(val)
                                  ? val.join(' · ')
                                  : String(val ?? '—')}
                              </button>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-2 py-1.5 text-center">
                        {editable && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!activeWorkspaceId) return;
                              try {
                                await deleteListRecord(activeWorkspaceId, rec.id);
                                toast.success('Record removed.');
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : 'Failed to delete record.');
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                            aria-label="Delete row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Attribute Column Modal */}
      <Modal open={addColOpen} onClose={() => setAddColOpen(false)} title="Add List Attribute" maxWidth="max-w-md">
        <form onSubmit={handleAddColumn} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Attribute Label *</label>
            <Input required value={newColLabel} onChange={(e) => setNewColLabel(e.target.value)} placeholder="Deal Tier" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Field Type</label>
            <Select value={newColType} onChange={(e) => setNewColType(e.target.value as FieldType)}>
              {FIELD_TYPES.map((ft) => (
                <option key={ft.value} value={ft.value}>{ft.label}</option>
              ))}
            </Select>
          </div>
          {(newColType === 'single_select' || newColType === 'multi_select') && (
            <div>
              <label className="block text-xs font-medium mb-1">Select Options (comma separated)</label>
              <Input value={newColOptions} onChange={(e) => setNewColOptions(e.target.value)} />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAddColOpen(false)}>Cancel</Button>
            <Button type="submit">Add Column</Button>
          </div>
        </form>
      </Modal>

      {/* Manage Columns Modal (Reorder, Resize, Change Field Type, Hide/Show) */}
      <Modal open={colModalOpen} onClose={() => setColModalOpen(false)} title="Configure List Columns" maxWidth="max-w-xl">
        <div className="space-y-2">
          {list.columns.map((col, idx) => (
            <div key={col.id} className="flex items-center gap-2 p-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
              <div className="flex-1 font-medium truncate">{col.label}</div>
              <Select
                className="w-32 h-7 text-xs"
                value={col.type}
                disabled={!editable}
                onChange={(e) => {
                  const next = [...list.columns];
                  next[idx] = { ...col, type: e.target.value as FieldType };
                  void updateColumns(next);
                }}
              >
                {FIELD_TYPES.map((ft) => (
                  <option key={ft.value} value={ft.value}>{ft.label}</option>
                ))}
              </Select>
              <Input
                type="number"
                className="w-20 h-7 text-xs"
                value={col.width || 150}
                disabled={!editable}
                onChange={(e) => {
                  const next = [...list.columns];
                  next[idx] = { ...col, width: Math.max(90, Math.min(420, Number(e.target.value) || 150)) };
                  void updateColumns(next);
                }}
              />
              <button
                type="button"
                disabled={!editable || idx === 0}
                onClick={() => void moveColumn(idx, -1)}
                className="px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                title="Move left"
              >
                ←
              </button>
              <button
                type="button"
                disabled={!editable || idx === list.columns.length - 1}
                onClick={() => void moveColumn(idx, 1)}
                className="px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                title="Move right"
              >
                <ArrowLeftRight className="w-3 h-3 inline" /> →
              </button>
              <button
                type="button"
                disabled={!editable}
                onClick={() => {
                  const next = [...list.columns];
                  next[idx] = { ...col, hidden: !col.hidden };
                  void updateColumns(next);
                }}
                className={`px-2 py-1 rounded border cursor-pointer ${
                  col.hidden ? 'bg-slate-200 dark:bg-slate-800 text-slate-500' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <EyeOff className="w-3 h-3 inline mr-1" />
                {col.hidden ? 'Hidden' : 'Visible'}
              </button>
            </div>
          ))}
        </div>
      </Modal>

      {/* Filters Modal */}
      <Modal open={filterModalOpen} onClose={() => setFilterModalOpen(false)} title="Filter List Records" maxWidth="max-w-lg">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs">
            <span>Operator:</span>
            <Select className="w-28 h-8 text-xs" value={filterLogic} onChange={(e) => setFilterLogic(e.target.value as 'AND' | 'OR')}>
              <option value="AND">ALL (AND)</option>
              <option value="OR">ANY (OR)</option>
            </Select>
          </div>
          {filters.map((rule, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <Select
                className="col-span-4 h-8 text-xs"
                value={rule.field}
                onChange={(e) => {
                  const next = [...filters];
                  next[idx] = { ...rule, field: e.target.value };
                  setFilters(next);
                }}
              >
                <option value="title">Record Name</option>
                {list.columns.map((c) => (
                  <option key={c.id} value={c.key}>{c.label}</option>
                ))}
              </Select>
              <Select
                className="col-span-3 h-8 text-xs"
                value={rule.operator}
                onChange={(e) => {
                  const next = [...filters];
                  next[idx] = { ...rule, operator: e.target.value as ViewFilterRule['operator'] };
                  setFilters(next);
                }}
              >
                <option value="contains">contains</option>
                <option value="equals">equals</option>
                <option value="not_equals">not equals</option>
                <option value="gt">&gt;</option>
                <option value="lt">&lt;</option>
              </Select>
              <Input
                className="col-span-4 h-8 text-xs"
                value={rule.value}
                onChange={(e) => {
                  const next = [...filters];
                  next[idx] = { ...rule, value: e.target.value };
                  setFilters(next);
                }}
              />
              <button
                type="button"
                onClick={() => setFilters(filters.filter((_, i) => i !== idx))}
                className="col-span-1 text-red-500 cursor-pointer"
              >
                ×
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFilters([...filters, { field: 'title', operator: 'contains', value: '' }])}
            >
              + Add Condition
            </Button>
            {filters.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setFilters([])}>Clear</Button>
            )}
          </div>
        </div>
      </Modal>

      {/* Save Custom View Modal */}
      <Modal open={saveViewOpen} onClose={() => setSaveViewOpen(false)} title="Save Custom View" maxWidth="max-w-md">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!activeWorkspaceId || !user || !viewName.trim()) return;
            try {
              await saveView(
                activeWorkspaceId,
                {
                  scope: 'list',
                  listId: list.id,
                  name: viewName,
                  filters,
                  filterLogic,
                  sortField: sortCol || undefined,
                  sortDirection: sortDir,
                  groupBy: groupBy || undefined,
                  hiddenColumns: list.columns.filter((c) => c.hidden).map((c) => c.key),
                  columnOrder: list.columns.map((c) => c.key),
                  isShared: viewShared,
                },
                { uid: user.uid }
              );
              setViewName('');
              setSaveViewOpen(false);
              toast.success('Custom view saved.');
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to save view.');
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">View Name *</label>
            <Input required value={viewName} onChange={(e) => setViewName(e.target.value)} placeholder="Tier 1 Strategic View" />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={viewShared} onChange={(e) => setViewShared(e.target.checked)} />
            <span>Share this view with all workspace team members</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSaveViewOpen(false)}>Cancel</Button>
            <Button type="submit">Save View</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
