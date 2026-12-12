import React, { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { acceptWorkspaceInvite, createDemoWorkspace, createWorkspace } from '@/src/services/crmService';
import { Button, Input, Select } from '@/src/components/ui/primitives';
import { Building2, Layers, Sparkles, UserPlus } from 'lucide-react';
import { getFriendlyErrorMessage } from '@/src/lib/utils';

export function WorkspaceOnboarding() {
  const { user, profile, logout } = useAuth();
  const { setActiveWorkspaceId } = useWorkspace();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [inviteWorkspaceId, setInviteWorkspaceId] = useState('');
  const [inviteId, setInviteId] = useState('');
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const displayName = profile?.displayName || user.displayName || user.email?.split('@')[0] || 'User';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const ws = await createWorkspace({
        name,
        domain,
        currency,
        ownerId: user.uid,
        ownerName: displayName,
        ownerEmail: user.email || '',
        ownerPhotoURL: user.photoURL || undefined,
      });
      setActiveWorkspaceId(ws.id);
      toast.success(`Workspace "${ws.name}" created.`);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to create workspace.'));
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    try {
      const ws = await createDemoWorkspace({
        uid: user.uid,
        name: displayName,
        email: user.email || '',
        photoURL: user.photoURL || undefined,
      });
      setActiveWorkspaceId(ws.id);
      toast.success('Acme Demo Workspace ready.');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to provision demo workspace.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteWorkspaceId.trim() || !inviteId.trim()) return;
    setLoading(true);
    try {
      await acceptWorkspaceInvite({
        workspaceId: inviteWorkspaceId.trim(),
        inviteId: inviteId.trim(),
        user: {
          uid: user.uid,
          email: user.email || '',
          displayName,
          photoURL: user.photoURL || undefined,
        },
      });
      setActiveWorkspaceId(inviteWorkspaceId.trim());
      toast.success('Joined workspace successfully.');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to accept invitation.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="max-w-3xl w-full grid md:grid-cols-5 gap-6">
        <div className="md:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Set up your CRM workspace
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Signed in as {user.email}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={logout}>
              Sign Out
            </Button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'create'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Create Workspace
            </button>
            <button
              type="button"
              onClick={() => setMode('join')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'join'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Join via Invite
            </button>
          </div>

          {mode === 'create' ? (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Workspace Name
                </label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Northwind Revenue"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Company Domain (optional)
                  </label>
                  <Input
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="northwind.io"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Default Currency
                  </label>
                  <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CAD">CAD ($)</option>
                    <option value="AUD">AUD ($)</option>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                <Building2 className="w-4 h-4" />
                {loading ? 'Creating workspace...' : 'Create Clean Workspace'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleAcceptInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Workspace ID
                </label>
                <Input
                  required
                  value={inviteWorkspaceId}
                  onChange={(e) => setInviteWorkspaceId(e.target.value)}
                  placeholder="ws_..."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Invitation Code
                </label>
                <Input
                  required
                  value={inviteId}
                  onChange={(e) => setInviteId(e.target.value)}
                  placeholder="inv_..."
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                <UserPlus className="w-4 h-4" />
                {loading ? 'Joining...' : 'Accept Workspace Invite'}
              </Button>
            </form>
          )}
        </div>

        <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300">
              <Layers className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Explore Acme Demo Workspace
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Launch a clearly marked sandbox workspace pre-loaded with sample contacts, companies, deals, custom lists, tasks, and an active automation rule.
            </p>
          </div>
          <Button variant="outline" className="w-full" onClick={handleDemo} disabled={loading}>
            <Sparkles className="w-4 h-4" />
            Launch Demo Workspace
          </Button>
        </div>
      </div>
    </div>
  );
}
