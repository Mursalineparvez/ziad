import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  FileText,
  Home,
  Kanban,
  List,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  Webhook,
  Workflow,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { Avatar, Button, Input, Modal, Select } from '@/src/components/ui/primitives';
import { canWrite, cn, formatCurrency, formatRelativeTime, ROLE_LABELS } from '@/src/lib/utils';
import {
  createCompany,
  createContact,
  createCrmList,
  createDeal,
  createDemoWorkspace,
  createNote,
  createTask,
  createWorkspace,
  markNotificationRead,
} from '@/src/services/crmService';

const NAV_ITEMS = [
  { label: 'Home', path: '/dashboard', icon: Home, accent: 'text-indigo-500' },
  { label: 'Contacts', path: '/contacts', icon: Users, accent: 'text-sky-500' },
  { label: 'Companies', path: '/companies', icon: Building2, accent: 'text-blue-500' },
  { label: 'Lists', path: '/lists', icon: List, accent: 'text-violet-500' },
  { label: 'Deals', path: '/deals', icon: Kanban, accent: 'text-emerald-500' },
  { label: 'Tasks', path: '/tasks', icon: CheckSquare, accent: 'text-amber-500' },
  { label: 'Calendar', path: '/calendar', icon: Calendar, accent: 'text-rose-500' },
  { label: 'Activities', path: '/activities', icon: Activity, accent: 'text-cyan-500' },
  { label: 'Reports', path: '/reports', icon: BarChart3, accent: 'text-indigo-500' },
  { label: 'Automations', path: '/automations', icon: Workflow, accent: 'text-purple-500' },
  { label: 'Integrations', path: '/integrations', icon: Webhook, accent: 'text-teal-500' },
  { label: 'Settings', path: '/settings', icon: Settings, accent: 'text-slate-500' },
];

export function AppShell({
  breadcrumbs,
  actions,
  rightPanel,
  children,
}: {
  breadcrumbs: { label: string; to?: string }[];
  actions?: React.ReactNode;
  rightPanel?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, profile, logout, isDemoMode, demoAccounts, signInAsDemoAccount, resetDemoData } = useAuth();
  const {
    workspace,
    memberships,
    activeWorkspaceId,
    setActiveWorkspaceId,
    currentRole,
    contacts,
    companies,
    deals,
    tasks,
    notes,
    lists,
    pipelines,
    notifications,
  } = useWorkspace();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [quickType, setQuickType] = useState<'contact' | 'company' | 'deal' | 'task' | 'note' | 'list' | 'meeting' | null>(null);
  const [createWsOpen, setCreateWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [wsSaving, setWsSaving] = useState(false);

  const wsMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Quick form states
  const [qTitle, setQTitle] = useState('');
  const [qEmail, setQEmail] = useState('');
  const [qValue, setQValue] = useState('25000');
  const [qBody, setQBody] = useState('');
  const [qDate, setQDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [qSaving, setQSaving] = useState(false);

  const actorName = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'User';
  const editable = canWrite(currentRole);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.recipientId === user?.uid && !n.read).length,
    [notifications, user?.uid]
  );

  // Global keyboard shortcuts & outside click handlers for popovers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setWsMenuOpen(false);
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setSearchOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setWsMenuOpen(false);
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setQuickActionOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setWsMenuOpen(false);
        setNotifOpen(false);
        setProfileMenuOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wsMenuRef.current && !wsMenuRef.current.contains(target)) {
        setWsMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { type: string; label: string; sub: string; to: string }[] = [];
    contacts.forEach((c) => {
      if (c.fullName.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.companyName?.toLowerCase().includes(q)) {
        results.push({ type: 'Contact', label: c.fullName, sub: c.companyName || c.email || c.status, to: `/contacts/${c.id}` });
      }
    });
    companies.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.industry?.toLowerCase().includes(q)) {
        results.push({ type: 'Company', label: c.name, sub: c.industry || c.location || c.status, to: `/companies/${c.id}` });
      }
    });
    deals.forEach((d) => {
      if (d.name.toLowerCase().includes(q) || d.companyName?.toLowerCase().includes(q)) {
        results.push({ type: 'Deal', label: d.name, sub: `${d.stage} · ${formatCurrency(d.value, d.currency)}`, to: `/deals/${d.id}` });
      }
    });
    tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        results.push({ type: t.isMeeting ? 'Meeting' : 'Task', label: t.title, sub: `${t.status} · Due ${t.dueDate}`, to: t.isMeeting ? '/calendar' : '/tasks' });
      }
    });
    notes.forEach((n) => {
      if (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
        results.push({ type: 'Note', label: n.title, sub: n.createdByName || 'Workspace note', to: '/activities' });
      }
    });
    lists.forEach((l) => {
      if (l.name.toLowerCase().includes(q)) {
        results.push({ type: 'List', label: l.name, sub: `${l.columns.length} attributes`, to: `/lists/${l.id}` });
      }
    });
    return results.slice(0, 14);
  }, [searchQuery, contacts, companies, deals, tasks, notes, lists]);

  const handleQuickCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !quickType || !qTitle.trim()) return;
    setQSaving(true);
    try {
      const actor = { uid: user.uid, name: actorName };
      if (quickType === 'contact') {
        const c = await createContact(
          activeWorkspaceId,
          { fullName: qTitle, email: qEmail || undefined, ownerId: user.uid, ownerName: actorName, status: 'lead', tags: [] },
          actor
        );
        toast.success(`Contact "${c.fullName}" created.`);
        navigate(`/contacts/${c.id}`);
      } else if (quickType === 'company') {
        const c = await createCompany(
          activeWorkspaceId,
          { name: qTitle, website: qEmail || undefined, ownerId: user.uid, ownerName: actorName, status: 'prospect', tags: [] },
          actor
        );
        toast.success(`Company "${c.name}" created.`);
        navigate(`/companies/${c.id}`);
      } else if (quickType === 'deal') {
        const defaultPipe = pipelines.find((p) => p.isDefault) || pipelines[0];
        const firstStage = defaultPipe?.stages[0];
        const d = await createDeal(
          activeWorkspaceId,
          {
            name: qTitle,
            value: Number(qValue) || 0,
            currency: workspace?.currency || 'BDT',
            pipelineId: defaultPipe?.id || 'default',
            stage: firstStage?.name || 'Lead',
            probability: firstStage?.probability ?? 10,
            ownerId: user.uid,
            ownerName: actorName,
          },
          actor
        );
        toast.success(`Deal "${d.name}" created.`);
        navigate(`/deals/${d.id}`);
      } else if (quickType === 'task' || quickType === 'meeting') {
        await createTask(
          activeWorkspaceId,
          {
            title: qTitle,
            description: qBody || undefined,
            assigneeId: user.uid,
            assigneeName: actorName,
            priority: 'medium',
            dueDate: qDate,
            status: 'todo',
            isMeeting: quickType === 'meeting',
            meetingStart: quickType === 'meeting' ? `${qDate}T10:00` : undefined,
            meetingEnd: quickType === 'meeting' ? `${qDate}T10:45` : undefined,
          },
          actor
        );
        toast.success(quickType === 'meeting' ? 'Meeting scheduled.' : 'Task created.');
        navigate(quickType === 'meeting' ? '/calendar' : '/tasks');
      } else if (quickType === 'note') {
        await createNote(activeWorkspaceId, { title: qTitle, content: qBody || qTitle }, actor);
        toast.success('Note saved.');
        navigate('/activities');
      } else if (quickType === 'list') {
        const l = await createCrmList(
          activeWorkspaceId,
          {
            name: qTitle,
            objectType: 'custom',
            columns: [
              { id: 'col_status', key: 'stage', label: 'Stage', type: 'single_select', width: 150, options: ['Open', 'In Review', 'Approved'] },
              { id: 'col_owner', key: 'owner', label: 'Owner', type: 'text', width: 150 },
              { id: 'col_val', key: 'value', label: 'Value', type: 'currency', width: 140 },
            ],
          },
          actor
        );
        toast.success(`List "${l.name}" created.`);
        navigate(`/lists/${l.id}`);
      }
      setQuickType(null);
      setQTitle('');
      setQEmail('');
      setQBody('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setQSaving(false);
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-slate-50 via-slate-50/90 to-indigo-50/35 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/20 border-r border-slate-200 dark:border-slate-800 select-none">
      {/* Workspace Switcher */}
      <div ref={wsMenuRef} className="h-14 px-3 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 relative">
        <button
          type="button"
          onClick={() => setWsMenuOpen((v) => !v)}
          className={cn(
            'flex items-center gap-2.5 min-w-0 px-2 py-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer',
            collapsed ? 'justify-center w-full' : 'flex-1'
          )}
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-600 text-white flex items-center justify-center font-display text-xs font-bold shrink-0 shadow-xs">
            {workspace?.name?.slice(0, 1).toUpperCase() || 'K'}
          </div>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {workspace?.name || 'Workspace'}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            className="hidden lg:flex p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {wsMenuOpen && (
          <div className="absolute left-3 top-13 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-1.5 z-40">
            <div className="px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              Workspaces
            </div>
            {memberships.map((m) => (
              <button
                key={m.workspaceId}
                type="button"
                onClick={() => {
                  setActiveWorkspaceId(m.workspaceId);
                  setWsMenuOpen(false);
                }}
                className={cn(
                  'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition-colors cursor-pointer',
                  m.workspaceId === activeWorkspaceId
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 font-medium'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                )}
              >
                <span className="truncate">{m.workspaceName}</span>
                <span className="text-xs text-slate-400 ml-2">
                  {m.isDemo ? 'Demo' : ROLE_LABELS[m.role]}
                </span>
              </button>
            ))}
            <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
            {isDemoMode ? (
              <div className="px-2.5 py-2 text-[11px] text-slate-500 dark:text-slate-400">
                Local Demo Sandbox · Sign in with Google to create cloud workspaces.
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setWsMenuOpen(false);
                    setCreateWsOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Workspace
                </button>
                <button
                  type="button"
                  disabled={wsSaving}
                  onClick={async () => {
                    if (!user || wsSaving) return;
                    setWsMenuOpen(false);
                    setWsSaving(true);
                    try {
                      const ws = await createDemoWorkspace({
                        uid: user.uid,
                        name: actorName,
                        email: user.email || '',
                        photoURL: user.photoURL || undefined,
                      });
                      setActiveWorkspaceId(ws.id);
                      toast.success('Demo workspace created.');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Failed to create demo workspace.');
                    } finally {
                      setWsSaving(false);
                    }
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Demo Workspace
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Quick Search & Quick Actions Trigger */}
      <div className="p-2.5 space-y-1.5">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className={cn(
            'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer',
            collapsed && 'justify-center px-0'
          )}
        >
          <Search className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Search CRM...</span>
              <span className="font-mono text-[10px] text-slate-400">⌘K</span>
            </>
          )}
        </button>
        {editable && (
          <button
            type="button"
            onClick={() => setQuickActionOpen(true)}
            className={cn(
              'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-medium shadow-xs transition-all cursor-pointer',
              collapsed && 'justify-center px-0'
            )}
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Quick Action</span>
                <span className="font-mono text-[10px] opacity-80">⌘J</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-1 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            location.pathname === item.path ||
            (item.path !== '/dashboard' && location.pathname.startsWith(item.path + '/'));
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileNavOpen(false)}
              title={collapsed ? item.label : undefined}
              className={cn(
                'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors whitespace-nowrap',
                collapsed && 'justify-center px-0',
                active
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 font-semibold shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/80 dark:hover:bg-slate-800/60'
              )}
            >
              <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-indigo-600 dark:text-indigo-400' : item.accent)} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Expand button if collapsed + Workspace Role Footer */}
      <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Expand sidebar"
            className="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
        <Link
          to="/project-guide"
          onClick={() => setMobileNavOpen(false)}
          title={collapsed ? 'Project Guide & Viva PDF (EN + বাংলা)' : undefined}
          className={cn(
            'flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-800/60 transition-colors',
            collapsed && 'justify-center px-0'
          )}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
          {!collapsed && <span>Viva &amp; Guide PDF (EN/BN)</span>}
        </Link>
        {!collapsed && (
          <div className="px-2 py-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>{workspace?.isDemo ? 'Demo Workspace' : 'Workspace'}</span>
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              {currentRole ? ROLE_LABELS[currentRole] : 'Member'}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-screen flex overflow-hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-150',
          collapsed ? 'w-16' : 'w-60'
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/40" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navigation Bar */}
        <header className="h-14 shrink-0 px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-white dark:bg-slate-950">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-slate-300 dark:text-slate-700">/</span>}
                  {crumb.to ? (
                    <Link
                      to={crumb.to}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 truncate whitespace-nowrap"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {actions}

            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Notifications Center */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                title="Notifications"
                className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-600" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-semibold">Notifications</span>
                    <span className="text-xs text-slate-500 tabular-nums">{unreadCount} unread</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.filter((n) => n.recipientId === user?.uid).length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        You are caught up on workspace notifications.
                      </div>
                    ) : (
                      notifications
                        .filter((n) => n.recipientId === user?.uid)
                        .slice(0, 12)
                        .map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={async () => {
                              setNotifOpen(false);
                              if (activeWorkspaceId && !n.read) {
                                try {
                                  await markNotificationRead(activeWorkspaceId, n.id);
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : 'Could not mark notification as read.');
                                }
                              }
                              if (n.entityType === 'task') navigate('/tasks');
                              else if (n.entityType === 'deal' && n.entityId) navigate(`/deals/${n.entityId}`);
                            }}
                            className={cn(
                              'w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer',
                              !n.read && 'bg-slate-50/70 dark:bg-slate-800/30'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                                {n.title}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                              {n.message}
                            </p>
                          </button>
                        ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Avatar src={profile?.photoURL || user?.photoURL} name={actorName} size="sm" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-1.5 z-40">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {actorName}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{user?.email}</div>
                  </div>
                  {isDemoMode && (
                    <div className="py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <div className="px-3 py-1 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                        Switch Demo Persona
                      </div>
                      {demoAccounts.map((acct) => (
                        <button
                          key={acct.uid}
                          type="button"
                          onClick={() => {
                            signInAsDemoAccount(acct.uid);
                            setProfileMenuOpen(false);
                            toast.success(`Switched to ${acct.displayName} (${ROLE_LABELS[acct.role]})`);
                          }}
                          className={cn(
                            'w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer',
                            acct.uid === user?.uid
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          )}
                        >
                          <span className="truncate">{acct.displayName}</span>
                          <span className="text-slate-400">{ROLE_LABELS[acct.role]}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          resetDemoData();
                          setProfileMenuOpen(false);
                          toast.success('Demo workspace restored to initial sample records.');
                        }}
                        className="w-full text-left px-3 py-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg mt-0.5 cursor-pointer"
                      >
                        Reset Demo Data
                      </button>
                    </div>
                  )}
                  <Link
                    to="/settings/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 mt-1"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Profile & Account Settings
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      setProfileMenuOpen(false);
                      await logout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {isDemoMode ? 'Exit Demo Account' : 'Sign Out'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport + Optional Right Detail Panel */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <main className="flex-1 overflow-y-auto bg-slate-50/40 dark:bg-slate-950 p-4 lg:p-6">
            {children}
          </main>
          {rightPanel && (
            <aside className="hidden xl:block w-88 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-y-auto p-5">
              {rightPanel}
            </aside>
          )}
        </div>
      </div>

      {/* Global Instant Search Modal (Cmd+K) */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search Workspace"
        description="Jump to contacts, companies, deals, tasks, notes, or custom lists."
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type a name, company, deal, or keyword..."
              className="pl-9"
            />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
            {!searchQuery.trim() ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Start typing to search across {contacts.length} contacts, {companies.length} companies, and {deals.length} deals.
              </div>
            ) : searchResults.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">No matching CRM records found.</div>
            ) : (
              searchResults.map((res, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery('');
                    navigate(res.to);
                  }}
                  className="w-full flex items-center justify-between py-2.5 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 text-left cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{res.label}</div>
                    <div className="text-xs text-slate-500">{res.sub}</div>
                  </div>
                  <span className="text-xs text-slate-400">{res.type}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* Global Quick Actions Palette (Cmd+J) */}
      <Modal
        open={quickActionOpen}
        onClose={() => setQuickActionOpen(false)}
        title="Quick Actions"
        description="Create records or jump directly into workflows."
        maxWidth="max-w-md"
      >
        <div className="grid grid-cols-1 gap-1.5">
          {[
            { id: 'contact' as const, label: 'Create Contact', icon: Users, color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/60 dark:text-sky-400' },
            { id: 'company' as const, label: 'Create Company', icon: Building2, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400' },
            { id: 'deal' as const, label: 'Create Deal', icon: Kanban, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400' },
            { id: 'task' as const, label: 'Create Task', icon: CheckSquare, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400' },
            { id: 'meeting' as const, label: 'Schedule Meeting', icon: Calendar, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400' },
            { id: 'note' as const, label: 'Add Note', icon: FileText, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400' },
            { id: 'list' as const, label: 'Create Custom List', icon: List, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/60 dark:text-violet-400' },
          ].map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => {
                  setQuickActionOpen(false);
                  setQuickType(act.id);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors cursor-pointer"
              >
                <span className={cn('w-7 h-7 rounded-md flex items-center justify-center shrink-0', act.color)}>
                  <Icon className="w-4 h-4" />
                </span>
                <span className="flex-1 font-medium">{act.label}</span>
                <Command className="w-3.5 h-3.5 text-slate-400" />
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Quick Create Dialog */}
      <Modal
        open={quickType !== null}
        onClose={() => {
          setQuickType(null);
          setQTitle('');
          setQEmail('');
          setQBody('');
        }}
        title={
          quickType === 'contact'
            ? 'New Contact'
            : quickType === 'company'
            ? 'New Company'
            : quickType === 'deal'
            ? 'New Deal'
            : quickType === 'task'
            ? 'New Task'
            : quickType === 'meeting'
            ? 'Schedule Meeting'
            : quickType === 'note'
            ? 'New Note'
            : 'New Custom List'
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleQuickCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {quickType === 'contact' ? 'Full Name' : quickType === 'company' ? 'Company Name' : 'Title'}
            </label>
            <Input required autoFocus value={qTitle} onChange={(e) => setQTitle(e.target.value)} placeholder="Enter name or title..." />
          </div>
          {(quickType === 'contact' || quickType === 'company') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {quickType === 'contact' ? 'Email' : 'Website'}
              </label>
              <Input
                value={qEmail}
                onChange={(e) => setQEmail(e.target.value)}
                placeholder={quickType === 'contact' ? 'farhana@company.com.bd' : 'https://company.com.bd'}
              />
            </div>
          )}
          {quickType === 'deal' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Estimated Value ({workspace?.currency || 'BDT'})
              </label>
              <Input type="number" min="0" value={qValue} onChange={(e) => setQValue(e.target.value)} />
            </div>
          )}
          {(quickType === 'task' || quickType === 'meeting') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Date</label>
              <Input type="date" value={qDate} onChange={(e) => setQDate(e.target.value)} />
            </div>
          )}
          {(quickType === 'note' || quickType === 'task' || quickType === 'meeting') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Details</label>
              <Input value={qBody} onChange={(e) => setQBody(e.target.value)} placeholder="Optional context..." />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setQuickType(null);
                setQTitle('');
                setQEmail('');
                setQBody('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={qSaving}>
              {qSaving ? 'Saving...' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* New Workspace Modal */}
      <Modal
        open={createWsOpen}
        onClose={() => setCreateWsOpen(false)}
        title="Create Workspace"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!user || !newWsName.trim() || wsSaving) return;
            setWsSaving(true);
            try {
              const ws = await createWorkspace({
                name: newWsName,
                ownerId: user.uid,
                ownerName: actorName,
                ownerEmail: user.email || '',
                ownerPhotoURL: user.photoURL || undefined,
              });
              setActiveWorkspaceId(ws.id);
              setNewWsName('');
              setCreateWsOpen(false);
              toast.success(`Switched to "${ws.name}"`);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to create workspace.');
            } finally {
              setWsSaving(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Workspace Name
            </label>
            <Input required value={newWsName} onChange={(e) => setNewWsName(e.target.value)} placeholder="Enterprise Sales" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateWsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={wsSaving}>
              {wsSaving ? 'Creating...' : 'Create Workspace'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
