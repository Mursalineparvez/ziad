import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Building2,
  Copy,
  CreditCard,
  Download,
  Kanban,
  ListChecks,
  Plus,
  Shield,
  Trash2,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import {
  Avatar,
  Button,
  ConfirmDialog,
  Input,
  Modal,
  Select,
  SemanticStatus,
} from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import {
  createCustomAttribute,
  createWorkspaceInvite,
  deleteCustomAttribute,
  getUserPrivateInfo,
  removeWorkspaceMember,
  revokeInvite,
  updateMemberRole,
  updatePipeline,
  updateUserProfile,
  updateWorkspaceDetails,
} from '@/src/services/crmService';
import {
  canManage,
  exportToCsv,
  formatRelativeTime,
  getFriendlyErrorMessage,
  isAdminRole,
  ROLE_LABELS,
} from '@/src/lib/utils';
import type { FieldType, PipelineStage, WorkspaceInvite, WorkspaceRole } from '@/src/types/crm';

type SettingsTab =
  | 'profile'
  | 'workspace'
  | 'team'
  | 'permissions'
  | 'custom-fields'
  | 'pipelines'
  | 'data'
  | 'billing';

const PATH_TO_TAB: Record<string, SettingsTab> = {
  '/settings': 'profile',
  '/settings/profile': 'profile',
  '/settings/workspace': 'workspace',
  '/settings/team': 'team',
  '/settings/permissions': 'permissions',
  '/settings/custom-fields': 'custom-fields',
};

const FIELD_TYPES: FieldType[] = [
  'text',
  'long_text',
  'number',
  'currency',
  'date',
  'email',
  'phone',
  'url',
  'checkbox',
  'single_select',
  'multi_select',
  'person',
  'company',
  'relation',
];

export function SettingsPage() {
  const { user, profile, sendResetEmail, isDemoMode } = useAuth();
  const { theme, setTheme } = useTheme();
  const {
    workspace,
    activeWorkspaceId,
    currentRole,
    members,
    invites,
    customAttributes,
    pipelines,
    contacts,
    companies,
    deals,
    tasks,
    activities,
    auditLogs,
  } = useWorkspace();

  const location = useLocation();
  const navigate = useNavigate();

  const routeTab = PATH_TO_TAB[location.pathname];
  const [localTab, setLocalTab] = useState<SettingsTab>(routeTab || 'profile');
  const activeTab: SettingsTab = routeTab && location.pathname !== '/settings' ? routeTab : localTab;

  const selectTab = (tab: SettingsTab) => {
    setLocalTab(tab);
    if (tab === 'profile' || tab === 'workspace' || tab === 'team' || tab === 'permissions' || tab === 'custom-fields') {
      navigate(`/settings/${tab}`);
    } else if (location.pathname !== '/settings') {
      navigate('/settings');
    }
  };

  useEffect(() => {
    if (routeTab && location.pathname !== '/settings') {
      setLocalTab(routeTab);
    }
  }, [routeTab, location.pathname]);

  const isAdmin = isAdminRole(currentRole);
  const manager = canManage(currentRole);
  const actorName = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'User';

  // Profile Form State
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [jobTitle, setJobTitle] = useState(profile?.jobTitle || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || user?.photoURL || '');
  const [phone, setPhone] = useState('');
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setJobTitle(profile?.jobTitle || '');
    setPhotoURL(profile?.photoURL || user?.photoURL || '');
    if (user?.uid) {
      getUserPrivateInfo(user.uid)
        .then((priv) => {
          if (priv?.phone) setPhone(priv.phone);
          if (priv?.timezone) setTimezone(priv.timezone);
        })
        .catch(() => {});
    }
  }, [profile, user]);

  // Workspace Form State
  const [wsName, setWsName] = useState(workspace?.name || '');
  const [wsDomain, setWsDomain] = useState(workspace?.domain || '');
  const [wsCurrency, setWsCurrency] = useState(workspace?.currency || 'USD');
  const [wsTimezone, setWsTimezone] = useState(workspace?.timezone || 'UTC');
  const [wsSaving, setWsSaving] = useState(false);

  useEffect(() => {
    if (workspace) {
      setWsName(workspace.name);
      setWsDomain(workspace.domain || '');
      setWsCurrency(workspace.currency || 'USD');
      setWsTimezone(workspace.timezone || 'UTC');
    }
  }, [workspace]);

  // Invite Modal State
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<WorkspaceInvite['role']>('member');
  const [inviting, setInviting] = useState(false);
  const [removeMemberTarget, setRemoveMemberTarget] = useState<{ uid: string; name: string } | null>(null);

  // Custom Attribute Form State
  const [attrOpen, setAttrOpen] = useState(false);
  const [attrEntity, setAttrEntity] = useState<'contact' | 'company' | 'deal'>('contact');
  const [attrLabel, setAttrLabel] = useState('');
  const [attrType, setAttrType] = useState<FieldType>('text');
  const [attrOptions, setAttrOptions] = useState('');
  const [attrRequired, setAttrRequired] = useState(false);
  const [attrSaving, setAttrSaving] = useState(false);

  // Pipeline Editor State
  const defaultPipe = useMemo(() => pipelines.find((p) => p.isDefault) || pipelines[0], [pipelines]);
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [pipeSaving, setPipeSaving] = useState(false);

  useEffect(() => {
    if (defaultPipe) {
      setStages(defaultPipe.stages);
    }
  }, [defaultPipe]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileSaving(true);
    try {
      await updateUserProfile(
        user.uid,
        { displayName, jobTitle, photoURL, phone, timezone, theme },
        user.email || ''
      );
      toast.success('Profile preferences updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !isAdmin) return;
    setWsSaving(true);
    try {
      await updateWorkspaceDetails(
        activeWorkspaceId,
        { name: wsName, domain: wsDomain, currency: wsCurrency, timezone: wsTimezone },
        { uid: user.uid, name: actorName }
      );
      toast.success('Workspace settings saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update workspace.');
    } finally {
      setWsSaving(false);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !workspace || !user || !inviteEmail.trim()) return;
    setInviting(true);
    try {
      const inv = await createWorkspaceInvite(
        activeWorkspaceId,
        workspace.name,
        { email: inviteEmail, role: inviteRole },
        { uid: user.uid, name: actorName }
      );
      toast.success(`Invitation created (${inv.id}). Share Workspace ID & Invite Code with ${inv.email}.`);
      setInviteEmail('');
      setInviteOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create invite.');
    } finally {
      setInviting(false);
    }
  };

  const handleCreateAttr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !attrLabel.trim()) return;
    setAttrSaving(true);
    try {
      const key = attrLabel
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      await createCustomAttribute(
        activeWorkspaceId,
        {
          entityType: attrEntity,
          key: key || 'custom_field',
          label: attrLabel,
          fieldType: attrType,
          options: attrOptions
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          required: attrRequired,
        },
        { uid: user.uid }
      );
      toast.success(`Custom field "${attrLabel}" added.`);
      setAttrLabel('');
      setAttrOptions('');
      setAttrRequired(false);
      setAttrOpen(false);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to create custom attribute.'));
    } finally {
      setAttrSaving(false);
    }
  };

  const handleSavePipeline = async () => {
    if (!activeWorkspaceId || !defaultPipe || !manager) return;
    const cleaned = stages.map((st) => ({
      ...st,
      name: st.name.trim(),
      probability: Math.max(0, Math.min(100, Math.round(Number(st.probability) || 0))),
    }));
    if (cleaned.length < 2) {
      toast.error('Pipelines must have at least 2 stages.');
      return;
    }
    if (cleaned.some((st) => !st.name)) {
      toast.error('Every pipeline stage needs a non-empty name.');
      return;
    }
    const lowerNames = new Set(cleaned.map((st) => st.name.toLowerCase()));
    if (lowerNames.size !== cleaned.length) {
      toast.error('Pipeline stage names must be unique.');
      return;
    }
    setPipeSaving(true);
    try {
      await updatePipeline(activeWorkspaceId, defaultPipe.id, { stages: cleaned });
      toast.success('Sales pipeline stages updated.');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to update pipeline.'));
    } finally {
      setPipeSaving(false);
    }
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'workspace', label: 'Workspace', icon: Building2 },
    { id: 'team', label: 'Team & Invites', icon: Users },
    { id: 'permissions', label: 'Roles & Audit', icon: Shield },
    { id: 'custom-fields', label: 'Custom Fields', icon: ListChecks },
    { id: 'pipelines', label: 'Pipelines', icon: Kanban },
    { id: 'data', label: 'Import & Export', icon: Download },
    { id: 'billing', label: 'Plan & Usage', icon: CreditCard },
  ];

  return (
    <AppShell breadcrumbs={[{ label: workspace?.name || 'Workspace', to: '/dashboard' }, { label: 'Settings' }]}>
      <div className="max-w-[1260px] mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Workspace & Account Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage personal preferences, workspace configuration, RBAC team permissions, custom attributes, and data exports.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Settings Menu */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 h-fit space-y-0.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTab(t.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Settings Content */}
          <div className="lg:col-span-3 space-y-6">
            {activeTab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
              >
                <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <Avatar src={photoURL} name={displayName || actorName} size="lg" />
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{actorName}</h2>
                    <p className="text-xs text-slate-500">
                      {user?.email} · {user?.emailVerified ? 'Verified Email' : 'Unverified'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Display Name
                    </label>
                    <Input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Job Title
                    </label>
                    <Input
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="VP of Revenue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Phone
                    </label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Timezone
                    </label>
                    <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Profile Photo URL
                    </label>
                    <Input
                      value={photoURL}
                      onChange={(e) => setPhotoURL(e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Appearance Theme
                    </label>
                    <Select
                      value={theme}
                      onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                    >
                      <option value="light">Light (Default)</option>
                      <option value="dark">Dark Mode</option>
                    </Select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      if (isDemoMode) {
                        toast.info('Password reset applies to registered email accounts only.');
                        return;
                      }
                      if (!user?.email) return;
                      try {
                        await sendResetEmail(user.email);
                        toast.success(`Password reset link sent to ${user.email}.`);
                      } catch (err) {
                        toast.error(getFriendlyErrorMessage(err, 'Could not send password reset email.'));
                      }
                    }}
                  >
                    Send Password Reset Email
                  </Button>
                  <Button type="submit" disabled={profileSaving}>
                    {profileSaving ? 'Saving...' : 'Save Profile'}
                  </Button>
                </div>
              </form>
            )}

            {activeTab === 'workspace' && (
              <form
                onSubmit={handleSaveWorkspace}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
              >
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Workspace Configuration
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Workspace ID: <code className="font-mono">{workspace?.id}</code>
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Workspace Name
                    </label>
                    <Input
                      required
                      disabled={!isAdmin}
                      value={wsName}
                      onChange={(e) => setWsName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Primary Domain
                    </label>
                    <Input
                      disabled={!isAdmin}
                      value={wsDomain}
                      onChange={(e) => setWsDomain(e.target.value)}
                      placeholder="company.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Default Currency
                    </label>
                    <Select
                      disabled={!isAdmin}
                      value={wsCurrency}
                      onChange={(e) => setWsCurrency(e.target.value)}
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="CAD">CAD ($)</option>
                      <option value="AUD">AUD ($)</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Default Timezone
                    </label>
                    <Input
                      disabled={!isAdmin}
                      value={wsTimezone}
                      onChange={(e) => setWsTimezone(e.target.value)}
                    />
                  </div>
                </div>
                {isAdmin && (
                  <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                    <Button type="submit" disabled={wsSaving}>
                      {wsSaving ? 'Saving...' : 'Save Workspace'}
                    </Button>
                  </div>
                )}
              </form>
            )}

            {activeTab === 'team' && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Workspace Members ({members.length})
                      </h2>
                      <p className="text-xs text-slate-500">Manage team roles and access control.</p>
                    </div>
                    {isAdmin && (
                      <Button size="sm" onClick={() => setInviteOpen(true)}>
                        <UserPlus className="w-3.5 h-3.5" />
                        Invite Member
                      </Button>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                        <tr>
                          <th className="text-left font-medium px-5 py-2.5">Member</th>
                          <th className="text-left font-medium px-5 py-2.5">Role</th>
                          <th className="text-left font-medium px-5 py-2.5">Status</th>
                          <th className="text-right font-medium px-5 py-2.5">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {members.map((m) => (
                          <tr key={m.userId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <Avatar src={m.photoURL} name={m.displayName} size="sm" />
                                <div>
                                  <div className="font-medium text-slate-900 dark:text-slate-100">
                                    {m.displayName}
                                  </div>
                                  <div className="text-xs text-slate-500">{m.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              {isAdmin && m.role !== 'owner' && m.userId !== user?.uid ? (
                                <Select
                                  value={m.role}
                                  className="w-32 h-8 text-xs"
                                  onChange={async (e) => {
                                    if (!activeWorkspaceId || !user) return;
                                    try {
                                      await updateMemberRole(
                                        activeWorkspaceId,
                                        m.userId,
                                        e.target.value as WorkspaceRole,
                                        { uid: user.uid, name: actorName }
                                      );
                                      toast.success(`Updated ${m.displayName}'s role.`);
                                    } catch (err) {
                                      toast.error(getFriendlyErrorMessage(err, 'Failed to update member role.'));
                                    }
                                  }}
                                >
                                  <option value="admin">Admin</option>
                                  <option value="manager">Manager</option>
                                  <option value="member">Member</option>
                                  <option value="viewer">Viewer</option>
                                </Select>
                              ) : (
                                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                  {ROLE_LABELS[m.role]}
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3">
                              <SemanticStatus status={m.status} />
                            </td>
                            <td className="px-5 py-3 text-right">
                              {isAdmin && m.role !== 'owner' && m.userId !== user?.uid && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setRemoveMemberTarget({ uid: m.userId, name: m.displayName })
                                  }
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Pending Invites */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Workspace Invitations ({invites.length})
                    </h3>
                  </div>
                  {invites.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">No invitations sent yet.</div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {invites.map((inv) => (
                        <div key={inv.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {inv.email}
                            </div>
                            <div className="text-xs text-slate-500 font-mono">
                              Role: {ROLE_LABELS[inv.role]} · Code: {inv.id} · Workspace: {inv.workspaceId}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <SemanticStatus status={inv.status === 'accepted' ? 'success' : inv.status === 'revoked' ? 'error' : 'warning'} />
                            {inv.status === 'pending' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(
                                      `Workspace ID: ${inv.workspaceId}\nInvite Code: ${inv.id}`
                                    );
                                    toast.success('Invite credentials copied.');
                                  } catch {
                                    toast.error('Clipboard copy unavailable.');
                                  }
                                }}
                              >
                                <Copy className="w-3.5 h-3.5" />
                                Copy Code
                              </Button>
                            )}
                            {isAdmin && inv.status === 'pending' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={async () => {
                                  if (!activeWorkspaceId) return;
                                  try {
                                    await revokeInvite(activeWorkspaceId, inv.id);
                                    toast.success('Invitation revoked.');
                                  } catch (err) {
                                    toast.error(getFriendlyErrorMessage(err, 'Failed to revoke invitation.'));
                                  }
                                }}
                              >
                                Revoke
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'permissions' && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Role-Based Access Control Matrix
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Enforced both in the interface and by Cloud Firestore Security Rules.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <tr>
                          <th className="text-left font-medium px-4 py-2.5">Capability</th>
                          <th className="text-center font-medium px-3 py-2.5">Owner</th>
                          <th className="text-center font-medium px-3 py-2.5">Admin</th>
                          <th className="text-center font-medium px-3 py-2.5">Manager</th>
                          <th className="text-center font-medium px-3 py-2.5">Member</th>
                          <th className="text-center font-medium px-3 py-2.5">Viewer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {[
                          ['Read CRM records, lists, reports', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes'],
                          ['Create & edit contacts, deals, tasks, notes', 'Yes', 'Yes', 'Yes', 'Yes', 'No'],
                          ['Delete records & customize pipeline/fields', 'Yes', 'Yes', 'Yes', 'No', 'No'],
                          ['Manage workspace settings, members, integrations', 'Yes', 'Yes', 'No', 'No', 'No'],
                          ['Delete workspace', 'Yes', 'No', 'No', 'No', 'No'],
                        ].map((row, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">{row[0]}</td>
                            {row.slice(1).map((cell, i) => (
                              <td key={i} className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-400">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Real Audit Logs (Admins & Owners) */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Workspace Security & Member Audit Logs
                    </h3>
                  </div>
                  {!isAdmin ? (
                    <div className="p-6 text-xs text-slate-500">
                      Audit logs are restricted to Workspace Owners and Admins.
                    </div>
                  ) : auditLogs.length === 0 ? (
                    <div className="p-6 text-xs text-slate-500">No audit events recorded yet.</div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
                      {auditLogs.map((log) => (
                        <div key={log.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{log.actorName}</span>{' '}
                            <span className="font-mono text-slate-600 dark:text-slate-400">{log.action}</span>
                            {log.details && <div className="text-slate-500 mt-0.5">{log.details}</div>}
                          </div>
                          <span className="text-slate-400 whitespace-nowrap">{formatRelativeTime(log.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'custom-fields' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Custom Attributes ({customAttributes.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Extend Contacts, Companies, and Deals with workspace-specific fields.
                    </p>
                  </div>
                  {manager && (
                    <Button size="sm" onClick={() => setAttrOpen(true)}>
                      <Plus className="w-3.5 h-3.5" />
                      Add Custom Field
                    </Button>
                  )}
                </div>
                {customAttributes.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No custom fields created yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {customAttributes.map((attr) => (
                      <div key={attr.id} className="px-5 py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {attr.label}{' '}
                            <span className="text-xs font-mono text-slate-500">({attr.key})</span>
                          </div>
                          <div className="text-xs text-slate-500 capitalize">
                            {attr.entityType} · {attr.fieldType.replace('_', ' ')}
                            {attr.required ? ' · Required' : ''}
                          </div>
                        </div>
                        {manager && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              if (!activeWorkspaceId) return;
                              try {
                                await deleteCustomAttribute(activeWorkspaceId, attr.id);
                                toast.success('Custom attribute deleted.');
                              } catch (err) {
                                toast.error(getFriendlyErrorMessage(err, 'Failed to delete custom attribute.'));
                              }
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'pipelines' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {defaultPipe?.name || 'Sales Pipeline Stages'}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Configure stage names and default win probabilities used on the Deals board.
                    </p>
                  </div>
                  {manager && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setStages((s) => [
                            ...s,
                            { id: `stage_${Date.now()}`, name: 'New Stage', probability: 50, color: '#6366f1' },
                          ])
                        }
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Stage
                      </Button>
                      <Button size="sm" onClick={handleSavePipeline} disabled={pipeSaving}>
                        {pipeSaving ? 'Saving...' : 'Save Stages'}
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  {stages.map((st, idx) => (
                    <div key={st.id} className="grid grid-cols-12 gap-2 items-center">
                      <Input
                        className="col-span-6"
                        disabled={!manager}
                        value={st.name}
                        onChange={(e) =>
                          setStages((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                        }
                      />
                      <Input
                        className="col-span-3 font-mono"
                        type="number"
                        min={0}
                        max={100}
                        disabled={!manager}
                        value={st.probability}
                        onChange={(e) =>
                          setStages((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, probability: Number(e.target.value) || 0 } : x))
                          )
                        }
                      />
                      <input
                        type="color"
                        disabled={!manager}
                        value={st.color}
                        onChange={(e) =>
                          setStages((prev) => prev.map((x, i) => (i === idx ? { ...x, color: e.target.value } : x)))
                        }
                        className="col-span-2 h-9 w-full rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                      />
                      {manager && stages.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setStages((prev) => prev.filter((_, i) => i !== idx))}
                          className="col-span-1 flex justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'data' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Workspace Data Import & Export
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Export clean CSV snapshots of your CRM database anytime, or bulk import contacts.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    onClick={() =>
                      exportToCsv(
                        'kestrel-contacts.csv',
                        contacts.map((c) => ({
                          FullName: c.fullName,
                          Email: c.email || '',
                          Phone: c.phone || '',
                          JobTitle: c.jobTitle || '',
                          Company: c.companyName || '',
                          Status: c.status,
                          Tags: c.tags.join('; '),
                        }))
                      )
                    }
                  >
                    <Download className="w-4 h-4" />
                    Export Contacts ({contacts.length})
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      exportToCsv(
                        'kestrel-companies.csv',
                        companies.map((c) => ({
                          Name: c.name,
                          Industry: c.industry || '',
                          Website: c.website || '',
                          Location: c.location || '',
                          Status: c.status,
                          AnnualRevenue: c.annualRevenue || 0,
                        }))
                      )
                    }
                  >
                    <Download className="w-4 h-4" />
                    Export Companies ({companies.length})
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      exportToCsv(
                        'kestrel-deals.csv',
                        deals.map((d) => ({
                          Name: d.name,
                          Company: d.companyName || '',
                          Contact: d.contactName || '',
                          Stage: d.stage,
                          Value: d.value,
                          Probability: d.probability,
                          ExpectedCloseDate: d.expectedCloseDate || '',
                        }))
                      )
                    }
                  >
                    <Download className="w-4 h-4" />
                    Export Deals ({deals.length})
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      exportToCsv(
                        'kestrel-tasks.csv',
                        tasks.map((t) => ({
                          Title: t.title,
                          Type: t.isMeeting ? 'Meeting' : 'Task',
                          Status: t.status,
                          Priority: t.priority,
                          DueDate: t.dueDate,
                          Assignee: t.assigneeName || '',
                        }))
                      )
                    }
                  >
                    <Download className="w-4 h-4" />
                    Export Tasks & Meetings ({tasks.length})
                  </Button>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Need to import contacts from a spreadsheet?</span>
                  <Link to="/contacts">
                    <Button size="sm" variant="outline">
                      Open Contacts CSV Importer &rarr;
                    </Button>
                  </Link>
                </div>
              </div>
            )}

            {activeTab === 'billing' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Workspace Plan & Capacity
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Structural seat & record utilization overview for {workspace?.name}.
                    </p>
                  </div>
                  <SemanticStatus status="active" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Active Seats</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">{members.length}</div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Contacts</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">{contacts.length}</div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Deals</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">{deals.length}</div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Activities</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">{activities.length}</div>
                  </div>
                </div>
                <div className="text-xs text-slate-500">
                  Tier: <strong>{workspace?.isDemo ? 'Demo Sandbox' : 'Enterprise Workspace'}</strong> · Billing is managed at the organization level.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Invite Member Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Workspace Member"
        description="Generates an email-locked invitation code for joining this workspace."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Teammate Email
            </label>
            <Input
              type="email"
              required
              autoFocus
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@company.com"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Workspace Role
            </label>
            <Select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as WorkspaceInvite['role'])}
            >
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="member">Member</option>
              <option value="viewer">Viewer</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={inviting}>
              {inviting ? 'Creating Invite...' : 'Generate Invite'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Custom Attribute Modal */}
      <Modal
        open={attrOpen}
        onClose={() => setAttrOpen(false)}
        title="Add Custom Attribute"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateAttr} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Object Type
            </label>
            <Select
              value={attrEntity}
              onChange={(e) => setAttrEntity(e.target.value as 'contact' | 'company' | 'deal')}
            >
              <option value="contact">Contact</option>
              <option value="company">Company</option>
              <option value="deal">Deal</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Field Label
            </label>
            <Input
              required
              value={attrLabel}
              onChange={(e) => setAttrLabel(e.target.value)}
              placeholder="Contract Renewal Date"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Field Type
            </label>
            <Select value={attrType} onChange={(e) => setAttrType(e.target.value as FieldType)}>
              {FIELD_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft.replace('_', ' ')}
                </option>
              ))}
            </Select>
          </div>
          {(attrType === 'single_select' || attrType === 'multi_select') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Options (comma separated)
              </label>
              <Input
                value={attrOptions}
                onChange={(e) => setAttrOptions(e.target.value)}
                placeholder="Tier 1, Tier 2, Enterprise"
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={attrRequired}
              onChange={(e) => setAttrRequired(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300"
            />
            <span>Required field</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAttrOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={attrSaving}>
              {attrSaving ? 'Adding...' : 'Add Field'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeMemberTarget)}
        onClose={() => setRemoveMemberTarget(null)}
        title="Remove Workspace Member"
        description={`Remove ${removeMemberTarget?.name} from this workspace? They will immediately lose access.`}
        confirmLabel="Remove Member"
        onConfirm={async () => {
          if (activeWorkspaceId && removeMemberTarget && user) {
            try {
              await removeWorkspaceMember(activeWorkspaceId, removeMemberTarget.uid, {
                uid: user.uid,
                name: actorName,
              });
              toast.success('Member removed from workspace.');
              setRemoveMemberTarget(null);
            } catch (err) {
              toast.error(getFriendlyErrorMessage(err, 'Failed to remove workspace member.'));
            }
          }
        }}
      />
    </AppShell>
  );
}
