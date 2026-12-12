import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowUpDown, Download, Plus, Search, Trash2 } from 'lucide-react';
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
  Textarea,
} from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canManage, canWrite, exportToCsv, formatCurrency, sanitizeUrl } from '@/src/lib/utils';
import { createCompany, deleteCompany, updateCompany } from '@/src/services/crmService';
import type { Company, CompanyStatus } from '@/src/types/crm';

export function CompaniesPage() {
  const { user, profile } = useAuth();
  const { activeWorkspaceId, currentRole, workspace, companies, contacts, deals, dataLoading } = useWorkspace();

  const editable = canWrite(currentRole);
  const manageable = canManage(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<'name' | 'industry' | 'annualRevenue'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);

  const [formName, setFormName] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [formIndustry, setFormIndustry] = useState('');
  const [formSize, setFormSize] = useState('50-100');
  const [formRevenue, setFormRevenue] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formLinkedin, setFormLinkedin] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formStatus, setFormStatus] = useState<CompanyStatus>('prospect');
  const [formTags, setFormTags] = useState('');
  const [saving, setSaving] = useState(false);

  const openForm = (company?: Company) => {
    if (company) {
      setEditing(company);
      setFormName(company.name);
      setFormWebsite(company.website || '');
      setFormIndustry(company.industry || '');
      setFormSize(company.companySize || '');
      setFormRevenue(company.annualRevenue ? String(company.annualRevenue) : '');
      setFormLocation(company.location || '');
      setFormAddress(company.address || '');
      setFormPhone(company.phone || '');
      setFormEmail(company.email || '');
      setFormLinkedin(company.linkedinUrl || '');
      setFormDesc(company.description || '');
      setFormStatus(company.status);
      setFormTags((company.tags || []).join(', '));
    } else {
      setEditing(null);
      setFormName('');
      setFormWebsite('');
      setFormIndustry('');
      setFormSize('50-100');
      setFormRevenue('');
      setFormLocation('');
      setFormAddress('');
      setFormPhone('');
      setFormEmail('');
      setFormLinkedin('');
      setFormDesc('');
      setFormStatus('prospect');
      setFormTags('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !formName.trim()) return;
    setSaving(true);
    try {
      const tags = formTags.split(',').map((t) => t.trim()).filter(Boolean);
      const parsedRev = formRevenue.trim() !== '' ? Number(formRevenue) : undefined;
      const rev = parsedRev !== undefined && Number.isFinite(parsedRev) && parsedRev >= 0 ? parsedRev : undefined;
      if (editing) {
        await updateCompany(
          activeWorkspaceId,
          editing.id,
          {
            name: formName,
            website: formWebsite,
            industry: formIndustry,
            companySize: formSize,
            annualRevenue: formRevenue.trim() === '' ? null : rev,
            location: formLocation,
            address: formAddress,
            phone: formPhone,
            email: formEmail,
            linkedinUrl: formLinkedin,
            description: formDesc,
            status: formStatus,
            tags,
          },
          { uid: user.uid, name: actorName }
        );
        toast.success('Company updated.');
      } else {
        await createCompany(
          activeWorkspaceId,
          {
            name: formName,
            website: formWebsite || undefined,
            industry: formIndustry || undefined,
            companySize: formSize || undefined,
            annualRevenue: rev,
            location: formLocation || undefined,
            address: formAddress || undefined,
            phone: formPhone || undefined,
            email: formEmail || undefined,
            linkedinUrl: formLinkedin || undefined,
            description: formDesc || undefined,
            ownerId: user.uid,
            ownerName: actorName,
            status: formStatus,
            tags,
          },
          { uid: user.uid, name: actorName }
        );
        toast.success('Company created.');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save company.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (q) {
          const hay = `${c.name} ${c.industry || ''} ${c.location || ''} ${c.website || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortField === 'annualRevenue') return ((a.annualRevenue || 0) - (b.annualRevenue || 0)) * dir;
        if (sortField === 'industry') return (a.industry || '').localeCompare(b.industry || '') * dir;
        return a.name.localeCompare(b.name) * dir;
      });
  }, [companies, search, statusFilter, sortField, sortDir]);

  return (
    <AppShell
      breadcrumbs={[{ label: 'CRM' }, { label: 'Companies' }]}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToCsv(
                'companies.csv',
                filtered.map((c) => ({
                  Name: c.name,
                  Industry: c.industry || '',
                  Size: c.companySize || '',
                  AnnualRevenue: c.annualRevenue || '',
                  Location: c.location || '',
                  Website: c.website || '',
                  Status: c.status,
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
              New Company
            </Button>
          )}
        </div>
      }
    >
      <div className="max-w-[1380px] mx-auto space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search companies..."
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
            {(['all', 'prospect', 'active', 'customer', 'partner'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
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
        </div>

        {dataLoading && companies.length === 0 ? (
          <TableSkeleton rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No companies found"
            description="Create your first company record to link contacts, deals, and activities."
            action={editable ? <Button onClick={() => openForm()}>Create Company</Button> : undefined}
          />
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="text-left font-medium px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSortField('name');
                          setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                        }}
                        className="inline-flex items-center gap-1 cursor-pointer"
                      >
                        Company <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="text-left font-medium px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSortField('industry');
                          setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                        }}
                        className="inline-flex items-center gap-1 cursor-pointer"
                      >
                        Industry <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="text-left font-medium px-4 py-2.5">Location & Size</th>
                    <th className="text-right font-medium px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSortField('annualRevenue');
                          setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                        }}
                        className="inline-flex items-center gap-1 cursor-pointer"
                      >
                        Annual Revenue <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="text-right font-medium px-4 py-2.5">Contacts / Deals</th>
                    <th className="text-left font-medium px-4 py-2.5">Status</th>
                    <th className="w-20 px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((comp) => {
                    const compContacts = contacts.filter((c) => c.companyId === comp.id).length;
                    const compDeals = deals.filter((d) => d.companyId === comp.id).length;
                    return (
                      <tr key={comp.id} className="h-11 hover:bg-indigo-50/40 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-2">
                          <Link to={`/companies/${comp.id}`} className="flex items-center gap-2.5 group">
                            <Avatar src={comp.logoURL} name={comp.name} size="sm" />
                            <div>
                              <div className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:underline">
                                {comp.name}
                              </div>
                              {comp.website && sanitizeUrl(comp.website) && (
                                <div className="text-xs text-slate-400 truncate max-w-[200px]">
                                  {comp.website.replace(/^https?:\/\//, '')}
                                </div>
                              )}
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-2 text-slate-700 dark:text-slate-300">{comp.industry || '—'}</td>
                        <td className="px-4 py-2 text-xs text-slate-500">
                          {[comp.location, comp.companySize].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                          {comp.annualRevenue ? formatCurrency(comp.annualRevenue, workspace?.currency) : '—'}
                        </td>
                        <td className="px-4 py-2 text-right text-xs text-slate-500 tabular-nums font-mono">
                          {compContacts} / {compDeals}
                        </td>
                        <td className="px-4 py-2">
                          <SemanticStatus status={comp.status} />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <div className="inline-flex items-center gap-1">
                            {editable && (
                              <button
                                type="button"
                                onClick={() => openForm(comp)}
                                className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
                              >
                                Edit
                              </button>
                            )}
                            {manageable && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(comp)}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'New Company'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Company Name *</label>
              <Input required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Padma Cloud Systems Ltd." />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <Select value={formStatus} onChange={(e) => setFormStatus(e.target.value as CompanyStatus)}>
                <option value="prospect">Prospect</option>
                <option value="active">Active</option>
                <option value="customer">Customer</option>
                <option value="partner">Partner</option>
                <option value="inactive">Inactive</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Website</label>
              <Input value={formWebsite} onChange={(e) => setFormWebsite(e.target.value)} placeholder="https://company.com.bd" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Industry</label>
              <Input value={formIndustry} onChange={(e) => setFormIndustry(e.target.value)} placeholder="IT & Cloud Services" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Company Size</label>
              <Input value={formSize} onChange={(e) => setFormSize(e.target.value)} placeholder="100-250" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Annual Revenue ({workspace?.currency || 'BDT'})</label>
              <Input type="number" min="0" value={formRevenue} onChange={(e) => setFormRevenue(e.target.value)} placeholder="50000000" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Location</label>
              <Input value={formLocation} onChange={(e) => setFormLocation(e.target.value)} placeholder="Gulshan-2, Dhaka 1212" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone</label>
              <Input value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="+880 1711-234567" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <Input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="hello@company.com.bd" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">LinkedIn URL</label>
              <Input value={formLinkedin} onChange={(e) => setFormLinkedin(e.target.value)} placeholder="https://linkedin.com/company/..." />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Address</label>
            <Input value={formAddress} onChange={(e) => setFormAddress(e.target.value)} placeholder="House 42, Road 71, Gulshan-2, Dhaka 1212" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <Textarea rows={3} value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Key business overview..." />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Tags (comma separated)</label>
            <Input value={formTags} onChange={(e) => setFormTags(e.target.value)} placeholder="enterprise, tier-1" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Company'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Company"
        description={`Delete "${deleteTarget?.name}" permanently?`}
        confirmLabel="Delete Company"
        onConfirm={async () => {
          if (activeWorkspaceId && deleteTarget) {
            try {
              await deleteCompany(activeWorkspaceId, deleteTarget.id);
              toast.success('Company deleted.');
              setDeleteTarget(null);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to delete company.');
            }
          }
        }}
      />
    </AppShell>
  );
}
