import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowUpDown,
  Download,
  Filter,
  GitMerge,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import {
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  SemanticStatus,
  TableSkeleton,
} from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canManage, canWrite, exportToCsv, formatShortDate, parseCsv, toDate } from '@/src/lib/utils';
import { createContact, deleteContact, saveView, updateContact } from '@/src/services/crmService';
import type { Contact, ContactStatus, ViewFilterRule } from '@/src/types/crm';

export function ContactsPage() {
  const { user, profile } = useAuth();
  const {
    activeWorkspaceId,
    currentRole,
    contacts,
    companies,
    members,
    customAttributes,
    savedViews,
    dataLoading,
  } = useWorkspace();

  const editable = canWrite(currentRole);
  const manageable = canManage(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<'fullName' | 'companyName' | 'status' | 'createdAt'>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [duplicatesOpen, setDuplicatesOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [filters, setFilters] = useState<ViewFilterRule[]>([]);
  const [filterLogic, setFilterLogic] = useState<'AND' | 'OR'>('AND');
  const [viewName, setViewName] = useState('');

  // Form states
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formJob, setFormJob] = useState('');
  const [formCompanyId, setFormCompanyId] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [formLinkedin, setFormLinkedin] = useState('');
  const [formSource, setFormSource] = useState('');
  const [formStatus, setFormStatus] = useState<ContactStatus>('lead');
  const [formTags, setFormTags] = useState('');
  const [formCustom, setFormCustom] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  const contactAttrs = useMemo(
    () => customAttributes.filter((a) => a.entityType === 'contact'),
    [customAttributes]
  );

  const contactViews = useMemo(
    () => savedViews.filter((v) => v.scope === 'contacts'),
    [savedViews]
  );

  const openForm = (contact?: Contact) => {
    if (contact) {
      setEditing(contact);
      setFormName(contact.fullName);
      setFormEmail(contact.email || '');
      setFormPhone(contact.phone || '');
      setFormJob(contact.jobTitle || '');
      setFormCompanyId(contact.companyId || '');
      setFormLocation(contact.location || '');
      setFormWebsite(contact.website || '');
      setFormLinkedin(contact.linkedinUrl || '');
      setFormSource(contact.source || '');
      setFormStatus(contact.status);
      setFormTags((contact.tags || []).join(', '));
      const cMap: Record<string, string> = {};
      Object.entries(contact.customAttributes || {}).forEach(([k, v]) => {
        cMap[k] = String(v ?? '');
      });
      setFormCustom(cMap);
    } else {
      setEditing(null);
      setFormName('');
      setFormEmail('');
      setFormPhone('');
      setFormJob('');
      setFormCompanyId('');
      setFormLocation('');
      setFormWebsite('');
      setFormLinkedin('');
      setFormSource('');
      setFormStatus('lead');
      setFormTags('');
      setFormCustom({});
    }
    setCreateOpen(true);
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !formName.trim()) return;
    setSaving(true);
    try {
      const company = companies.find((c) => c.id === formCompanyId);
      const parts = formName.trim().split(/\s+/);
      const tags = formTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      if (editing) {
        await updateContact(
          activeWorkspaceId,
          editing.id,
          {
            fullName: formName,
            firstName: parts[0] || '',
            lastName: parts.slice(1).join(' '),
            email: formEmail,
            phone: formPhone,
            jobTitle: formJob,
            companyId: company?.id || '',
            companyName: company?.name || '',
            location: formLocation,
            website: formWebsite,
            linkedinUrl: formLinkedin,
            source: formSource,
            status: formStatus,
            tags,
            customAttributes: Object.keys(formCustom).length ? formCustom : {},
          },
          { uid: user.uid, name: actorName }
        );
        toast.success('Contact updated.');
      } else {
        await createContact(
          activeWorkspaceId,
          {
            fullName: formName,
            firstName: parts[0],
            lastName: parts.slice(1).join(' ') || undefined,
            email: formEmail || undefined,
            phone: formPhone || undefined,
            jobTitle: formJob || undefined,
            companyId: company?.id,
            companyName: company?.name,
            location: formLocation || undefined,
            website: formWebsite || undefined,
            linkedinUrl: formLinkedin || undefined,
            ownerId: user.uid,
            ownerName: actorName,
            source: formSource || undefined,
            status: formStatus,
            tags,
            customAttributes: Object.keys(formCustom).length ? formCustom : undefined,
          },
          { uid: user.uid, name: actorName }
        );
        toast.success('Contact created.');
      }
      setCreateOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save contact.');
    } finally {
      setSaving(false);
    }
  };

  // Duplicate detection by normalized email or fullName
  const duplicateGroups = useMemo(() => {
    const byKey = new Map<string, Contact[]>();
    contacts.forEach((c) => {
      const emailKey = c.email?.trim().toLowerCase();
      const nameKey = c.fullName.trim().toLowerCase();
      const key = emailKey || nameKey;
      if (!key) return;
      const arr = byKey.get(key) || [];
      arr.push(c);
      byKey.set(key, arr);
    });
    return Array.from(byKey.values()).filter((g) => g.length > 1);
  }, [contacts]);

  const handleMergeGroup = async (group: Contact[]) => {
    if (!activeWorkspaceId || !user || group.length < 2 || saving) return;
    setSaving(true);
    try {
      const [primary, ...rest] = group;
      const mergedTags = Array.from(new Set(group.flatMap((g) => g.tags || [])));
      const patch: Partial<Contact> = {
        email: primary.email || rest.find((r) => r.email)?.email,
        phone: primary.phone || rest.find((r) => r.phone)?.phone,
        jobTitle: primary.jobTitle || rest.find((r) => r.jobTitle)?.jobTitle,
        companyId: primary.companyId || rest.find((r) => r.companyId)?.companyId,
        companyName: primary.companyName || rest.find((r) => r.companyName)?.companyName,
        location: primary.location || rest.find((r) => r.location)?.location,
        tags: mergedTags,
      };
      await updateContact(activeWorkspaceId, primary.id, patch, { uid: user.uid, name: actorName });
      for (const dup of rest) {
        await deleteContact(activeWorkspaceId, dup.id);
      }
      toast.success(`Merged ${group.length} duplicate records into ${primary.fullName}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to merge duplicate contacts.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (q) {
          const hay = `${c.fullName} ${c.email || ''} ${c.companyName || ''} ${c.jobTitle || ''} ${c.location || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (filters.length > 0) {
          const evalRule = (r: ViewFilterRule) => {
            const raw = String((c as unknown as Record<string, unknown>)[r.field] ?? '').toLowerCase();
            const val = r.value.toLowerCase();
            if (r.operator === 'contains') return raw.includes(val);
            if (r.operator === 'equals') return raw === val;
            if (r.operator === 'not_equals') return raw !== val;
            return true;
          };
          return filterLogic === 'AND' ? filters.every(evalRule) : filters.some(evalRule);
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortField === 'fullName') return a.fullName.localeCompare(b.fullName) * dir;
        if (sortField === 'companyName') return (a.companyName || '').localeCompare(b.companyName || '') * dir;
        if (sortField === 'status') return a.status.localeCompare(b.status) * dir;
        const at = toDate(a.createdAt)?.getTime() || 0;
        const bt = toDate(b.createdAt)?.getTime() || 0;
        return (at - bt) * dir;
      });
  }, [contacts, search, statusFilter, filters, filterLogic, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeWorkspaceId || !user) return;
    setImporting(true);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        toast.error('CSV file is empty or missing headers.');
        return;
      }
      let count = 0;
      for (const row of rows.slice(0, 50)) {
        const fullName = row['Full Name'] || row['fullName'] || row['name'] || row['Name'] || `${row['First Name'] || ''} ${row['Last Name'] || ''}`.trim();
        if (!fullName) continue;
        const rawCompany = (row['Company'] || row['company'] || '').trim();
        const matchedCompany = rawCompany
          ? companies.find((c) => c.name.trim().toLowerCase() === rawCompany.toLowerCase())
          : undefined;
        await createContact(
          activeWorkspaceId,
          {
            fullName,
            email: row['Email'] || row['email'] || undefined,
            phone: row['Phone'] || row['phone'] || undefined,
            jobTitle: row['Job Title'] || row['title'] || undefined,
            companyId: matchedCompany?.id,
            companyName: matchedCompany?.name || rawCompany || undefined,
            location: row['Location'] || row['location'] || undefined,
            ownerId: user.uid,
            ownerName: actorName,
            status: 'lead',
            tags: ['csv-import'],
          },
          { uid: user.uid, name: actorName }
        );
        count++;
      }
      toast.success(`Imported ${count} contacts.`);
      setImportOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to import CSV contacts.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: 'CRM' }, { label: 'Contacts' }]}
      actions={
        <div className="flex items-center gap-2">
          {duplicateGroups.length > 0 && manageable && (
            <Button variant="outline" size="sm" onClick={() => setDuplicatesOpen(true)}>
              <GitMerge className="w-3.5 h-3.5" />
              Duplicates ({duplicateGroups.length})
            </Button>
          )}
          {editable && (
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="w-3.5 h-3.5" />
              Import
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToCsv(
                'contacts.csv',
                filtered.map((c) => ({
                  FullName: c.fullName,
                  Email: c.email || '',
                  Phone: c.phone || '',
                  JobTitle: c.jobTitle || '',
                  Company: c.companyName || '',
                  Status: c.status,
                  Location: c.location || '',
                  Owner: c.ownerName || '',
                  Tags: (c.tags || []).join('; '),
                }))
              )
            }
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </Button>
          {editable && (
            <Button size="sm" onClick={() => openForm()}>
              <Plus className="w-3.5 h-3.5" />
              New Contact
            </Button>
          )}
        </div>
      }
    >
      <div className="max-w-[1380px] mx-auto space-y-4">
        {/* Toolbar & Saved Views */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search contacts..."
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              {(['all', 'lead', 'prospect', 'active', 'customer'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <Button variant="outline" size="sm" onClick={() => setAdvancedOpen(true)}>
              <Filter className="w-3.5 h-3.5" />
              Filters {filters.length > 0 ? `(${filters.length})` : ''}
            </Button>

            {contactViews.length > 0 && (
              <Select
                className="w-44 h-8 text-xs"
                value=""
                onChange={(e) => {
                  const v = contactViews.find((sv) => sv.id === e.target.value);
                  if (v) {
                    setFilters(v.filters);
                    setFilterLogic(v.filterLogic);
                    toast.success(`Applied view "${v.name}"`);
                  }
                }}
              >
                <option value="">Saved Views...</option>
                {contactViews.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </Select>
            )}
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.size > 0 && editable && (
            <div className="flex items-center gap-2.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs shadow-xs">
              <span className="font-medium tabular-nums">{selectedIds.size} selected</span>
              <button
                type="button"
                onClick={async () => {
                  if (!activeWorkspaceId || !user) return;
                  try {
                    for (const id of selectedIds) {
                      await updateContact(activeWorkspaceId, id, { status: 'customer' }, { uid: user.uid, name: actorName });
                    }
                    setSelectedIds(new Set());
                    toast.success('Updated selected contacts to Customer.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to update selected contacts.');
                  }
                }}
                className="underline hover:text-indigo-100 cursor-pointer"
              >
                Mark Customer
              </button>
              {manageable && (
                <button
                  type="button"
                  onClick={() => setBulkDeleteOpen(true)}
                  className="underline text-rose-200 hover:text-white cursor-pointer"
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>

        {/* Data Table */}
        {dataLoading && contacts.length === 0 ? (
          <TableSkeleton rows={8} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No contacts match your filters"
            description="Add a new contact, import a CSV, or clear active search filters."
            action={
              editable ? (
                <Button onClick={() => openForm()}>
                  <Plus className="w-4 h-4" />
                  Create Contact
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="w-10 px-4 py-2.5 text-left">
                      <input
                        type="checkbox"
                        checked={paginated.length > 0 && paginated.every((c) => selectedIds.has(c.id))}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds(new Set(paginated.map((c) => c.id)));
                          } else {
                            setSelectedIds(new Set());
                          }
                        }}
                      />
                    </th>
                    <th className="text-left font-medium px-4 py-2.5">
                      <button type="button" onClick={() => toggleSort('fullName')} className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900">
                        Contact <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="text-left font-medium px-4 py-2.5">
                      <button type="button" onClick={() => toggleSort('companyName')} className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900">
                        Company <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="text-left font-medium px-4 py-2.5">Email & Phone</th>
                    <th className="text-left font-medium px-4 py-2.5">
                      <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900">
                        Status <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="text-left font-medium px-4 py-2.5">Tags</th>
                    <th className="text-right font-medium px-4 py-2.5">Added</th>
                    <th className="w-20 px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginated.map((c) => (
                    <tr key={c.id} className="h-11 hover:bg-indigo-50/40 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(c.id)}
                          onChange={(e) => {
                            const next = new Set(selectedIds);
                            if (e.target.checked) next.add(c.id);
                            else next.delete(c.id);
                            setSelectedIds(next);
                          }}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Link to={`/contacts/${c.id}`} className="flex items-center gap-2.5 group">
                          <Avatar src={c.photoURL} name={c.fullName} size="sm" />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:underline truncate">
                              {c.fullName}
                            </div>
                            {c.jobTitle && (
                              <div className="text-xs text-slate-500 truncate">{c.jobTitle}</div>
                            )}
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-2 text-slate-700 dark:text-slate-300">
                        {c.companyId ? (
                          <Link to={`/companies/${c.companyId}`} className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline">
                            {c.companyName || 'Company'}
                          </Link>
                        ) : (
                          c.companyName || '—'
                        )}
                      </td>
                      <td className="px-4 py-2 text-xs text-slate-600 dark:text-slate-400">
                        <div>{c.email || '—'}</div>
                        {c.phone && <div className="tabular-nums text-slate-400">{c.phone}</div>}
                      </td>
                      <td className="px-4 py-2">
                        <SemanticStatus status={c.status} />
                      </td>
                      <td className="px-4 py-2 text-xs text-slate-500">
                        {c.tags && c.tags.length > 0 ? c.tags.join(' · ') : '—'}
                      </td>
                      <td className="px-4 py-2 text-right text-xs text-slate-500 tabular-nums">
                        {formatShortDate(c.createdAt)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          {editable && (
                            <button
                              type="button"
                              onClick={() => openForm(c)}
                              className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                          {manageable && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label="Delete contact"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <span className="tabular-nums">
                Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
                  Previous
                </Button>
                <span className="tabular-nums">Page {currentPage} of {totalPages}</span>
                <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Contact Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={editing ? `Edit ${editing.fullName}` : 'New Contact'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveContact} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name *</label>
              <Input required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Farhana Yasmin" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <Select value={formStatus} onChange={(e) => setFormStatus(e.target.value as ContactStatus)}>
                <option value="lead">Lead</option>
                <option value="prospect">Prospect</option>
                <option value="active">Active</option>
                <option value="customer">Customer</option>
                <option value="churned">Churned</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <Input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="farhana@company.com.bd" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone</label>
              <Input value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="+880 1711-889900" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Job Title</label>
              <Input value={formJob} onChange={(e) => setFormJob(e.target.value)} placeholder="Head of Sales" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Company</label>
              <Select value={formCompanyId} onChange={(e) => setFormCompanyId(e.target.value)}>
                <option value="">No company linked</option>
                {companies.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Location</label>
              <Input value={formLocation} onChange={(e) => setFormLocation(e.target.value)} placeholder="Gulshan-2, Dhaka" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Source</label>
              <Input value={formSource} onChange={(e) => setFormSource(e.target.value)} placeholder="Inbound, Referral, Outbound" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Website</label>
              <Input value={formWebsite} onChange={(e) => setFormWebsite(e.target.value)} placeholder="https://..." />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">LinkedIn URL</label>
              <Input value={formLinkedin} onChange={(e) => setFormLinkedin(e.target.value)} placeholder="https://linkedin.com/in/..." />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Tags (comma separated)</label>
            <Input value={formTags} onChange={(e) => setFormTags(e.target.value)} placeholder="enterprise, champion, q4" />
          </div>

          {contactAttrs.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Custom Attributes</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {contactAttrs.map((attr) => (
                  <div key={attr.id}>
                    <label className="block text-xs font-medium mb-1">{attr.label}</label>
                    {attr.fieldType === 'single_select' ? (
                      <Select
                        value={formCustom[attr.key] || ''}
                        onChange={(e) => setFormCustom((p) => ({ ...p, [attr.key]: e.target.value }))}
                      >
                        <option value="">Select...</option>
                        {attr.options.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        value={formCustom[attr.key] || ''}
                        onChange={(e) => setFormCustom((p) => ({ ...p, [attr.key]: e.target.value }))}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Contact'}</Button>
          </div>
        </form>
      </Modal>

      {/* Advanced Filters Modal */}
      <Modal open={advancedOpen} onClose={() => setAdvancedOpen(false)} title="Advanced Filters & Saved Views" maxWidth="max-w-lg">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs">
            <span>Match</span>
            <Select className="w-24 h-8 text-xs" value={filterLogic} onChange={(e) => setFilterLogic(e.target.value as 'AND' | 'OR')}>
              <option value="AND">ALL (AND)</option>
              <option value="OR">ANY (OR)</option>
            </Select>
            <span>conditions</span>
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
                <option value="fullName">Full Name</option>
                <option value="email">Email</option>
                <option value="companyName">Company</option>
                <option value="location">Location</option>
                <option value="source">Source</option>
                <option value="status">Status</option>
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
              </Select>
              <Input
                className="col-span-4 h-8 text-xs"
                value={rule.value}
                onChange={(e) => {
                  const next = [...filters];
                  next[idx] = { ...rule, value: e.target.value };
                  setFilters(next);
                }}
                placeholder="Value..."
              />
              <button
                type="button"
                onClick={() => setFilters(filters.filter((_, i) => i !== idx))}
                className="col-span-1 text-xs text-red-500 cursor-pointer"
              >
                ×
              </button>
            </div>
          ))}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFilters([...filters, { field: 'fullName', operator: 'contains', value: '' }])}
            >
              + Add Condition
            </Button>
            {filters.length > 0 && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setFilters([])}>
                Clear All
              </Button>
            )}
          </div>

          {editable && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <Input
                value={viewName}
                onChange={(e) => setViewName(e.target.value)}
                placeholder="Save current filter as view..."
                className="h-8 text-xs"
              />
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  if (!activeWorkspaceId || !user || !viewName.trim()) return;
                  try {
                    await saveView(
                      activeWorkspaceId,
                      { scope: 'contacts', name: viewName, filters, filterLogic, isShared: true },
                      { uid: user.uid }
                    );
                    setViewName('');
                    toast.success('Saved view created.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to save view.');
                  }
                }}
              >
                Save View
              </Button>
            </div>
          )}
        </div>
      </Modal>

      {/* CSV Import Modal */}
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import Contacts from CSV" maxWidth="max-w-md">
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Upload a CSV with headers such as <code className="font-mono">Full Name, Email, Phone, Job Title, Company, Location</code>. Up to 50 rows per import batch.
          </p>
          <input type="file" accept=".csv" disabled={importing} onChange={handleImportCsv} className="text-sm" />
          {importing && <div className="text-xs text-indigo-600 dark:text-indigo-400">Importing contacts...</div>}
        </div>
      </Modal>

      {/* Duplicate Merge Modal */}
      <Modal open={duplicatesOpen} onClose={() => setDuplicatesOpen(false)} title="Duplicate Contacts Detected" maxWidth="max-w-lg">
        <div className="space-y-4">
          {duplicateGroups.map((group, idx) => (
            <div key={idx} className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium">{group[0].fullName}</div>
                <div className="text-xs text-slate-500">
                  {group.length} matching records · {group[0].email || 'Same name'}
                </div>
              </div>
              <Button size="sm" onClick={() => handleMergeGroup(group)}>
                <GitMerge className="w-3.5 h-3.5" />
                Merge
              </Button>
            </div>
          ))}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Contact"
        description={`Are you sure you want to delete "${deleteTarget?.fullName}"? This action cannot be undone.`}
        confirmLabel="Delete Contact"
        onConfirm={async () => {
          if (activeWorkspaceId && deleteTarget) {
            try {
              await deleteContact(activeWorkspaceId, deleteTarget.id);
              toast.success('Contact deleted.');
              setDeleteTarget(null);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to delete contact.');
            }
          }
        }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        title="Delete Selected Contacts"
        description={`Delete ${selectedIds.size} selected contacts permanently?`}
        confirmLabel="Delete Selected"
        onConfirm={async () => {
          if (activeWorkspaceId) {
            try {
              for (const id of selectedIds) {
                await deleteContact(activeWorkspaceId, id);
              }
              setSelectedIds(new Set());
              setBulkDeleteOpen(false);
              toast.success('Selected contacts deleted.');
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to delete selected contacts.');
            }
          }
        }}
      />
    </AppShell>
  );
}
