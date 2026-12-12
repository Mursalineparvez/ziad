import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, subDays, subMonths } from 'date-fns';
import {
  Activity as ActivityIcon,
  CalendarClock,
  DollarSign,
  Download,
  Mail,
  Phone,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Avatar, Button, Modal, SemanticStatus } from '@/src/components/ui/primitives';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { exportToCsv, formatCurrency, formatRelativeTime, formatShortDate, toDate } from '@/src/lib/utils';

type DateRange = '7d' | '30d' | '90d' | '12m' | 'all';

const STAGE_COLOR_MAP: Record<string, string> = {
  Lead: '#64748b',
  Qualified: '#0ea5e9',
  'Meeting Scheduled': '#6366f1',
  'Proposal Sent': '#8b5cf6',
  Negotiation: '#f59e0b',
  Won: '#10b981',
  Lost: '#ef4444',
};

const ACTIVITY_STYLE: Record<string, { bg: string; icon: React.ComponentType<{ className?: string }> }> = {
  call: { bg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400', icon: Phone },
  email: { bg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400', icon: Mail },
  meeting: { bg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400', icon: CalendarClock },
  deal_update: { bg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400', icon: TrendingUp },
};

const DEFAULT_WIDGETS = {
  kpis: true,
  revenueChart: true,
  stageChart: true,
  tasksAndMeetings: true,
  recentActivities: true,
  recentContacts: true,
  teamPerformance: true,
};

export function DashboardPage() {
  const { workspace, contacts, companies, deals, tasks, activities, members } = useWorkspace();
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [widgets, setWidgets] = useState<typeof DEFAULT_WIDGETS>(() => {
    try {
      const saved = localStorage.getItem('kestrel_dash_widgets');
      return saved ? { ...DEFAULT_WIDGETS, ...JSON.parse(saved) } : DEFAULT_WIDGETS;
    } catch {
      return DEFAULT_WIDGETS;
    }
  });

  const toggleWidget = (key: keyof typeof DEFAULT_WIDGETS) => {
    setWidgets((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('kestrel_dash_widgets', JSON.stringify(next));
      } catch {
        // Ignore storage failure
      }
      return next;
    });
  };

  const cutoffDate = useMemo(() => {
    const now = new Date();
    if (dateRange === '7d') return subDays(now, 7);
    if (dateRange === '30d') return subDays(now, 30);
    if (dateRange === '90d') return subDays(now, 90);
    if (dateRange === '12m') return subMonths(now, 12);
    return null;
  }, [dateRange]);

  const inRange = (val: unknown) => {
    if (!cutoffDate) return true;
    const d = toDate(val);
    return d ? d >= cutoffDate : true;
  };

  const filteredContacts = useMemo(() => contacts.filter((c) => inRange(c.createdAt)), [contacts, cutoffDate]);
  const filteredCompanies = useMemo(() => companies.filter((c) => inRange(c.createdAt)), [companies, cutoffDate]);
  const filteredDeals = useMemo(() => deals.filter((d) => inRange(d.createdAt)), [deals, cutoffDate]);
  const filteredActivities = useMemo(() => activities.filter((a) => inRange(a.occurredAt || a.createdAt)), [activities, cutoffDate]);

  const currency = workspace?.currency || 'BDT';

  const metrics = useMemo(() => {
    const wonDeals = filteredDeals.filter((d) => d.stage.toLowerCase() === 'won');
    const lostDeals = filteredDeals.filter((d) => d.stage.toLowerCase() === 'lost');
    const openDeals = filteredDeals.filter((d) => !['won', 'lost'].includes(d.stage.toLowerCase()));
    const totalRevenue = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0);
    const openPipelineValue = openDeals.reduce((sum, d) => sum + (d.value || 0), 0);
    const closedCount = wonDeals.length + lostDeals.length;
    const conversionRate = closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0;
    const upcomingMeetings = tasks.filter((t) => t.isMeeting && t.status !== 'completed' && t.status !== 'cancelled').length;
    const pendingTasks = tasks.filter((t) => !t.isMeeting && (t.status === 'todo' || t.status === 'in_progress')).length;

    return {
      totalContacts: filteredContacts.length,
      totalCompanies: filteredCompanies.length,
      activeDeals: openDeals.length,
      openPipelineValue,
      totalRevenue,
      conversionRate,
      upcomingMeetings,
      pendingTasks,
    };
  }, [filteredContacts, filteredCompanies, filteredDeals, tasks]);

  const revenueByMonth = useMemo(() => {
    const map = new Map<string, { month: string; revenue: number; pipeline: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const m = subMonths(now, i);
      const key = format(m, 'yyyy-MM');
      map.set(key, { month: format(m, 'MMM yy'), revenue: 0, pipeline: 0 });
    }
    filteredDeals.forEach((d) => {
      const dateObj = toDate(d.expectedCloseDate) || toDate(d.createdAt) || now;
      const key = format(dateObj, 'yyyy-MM');
      const entry = map.get(key) || { month: format(dateObj, 'MMM yy'), revenue: 0, pipeline: 0 };
      if (d.stage.toLowerCase() === 'won') {
        entry.revenue += d.value || 0;
      } else if (d.stage.toLowerCase() !== 'lost') {
        entry.pipeline += d.value || 0;
      }
      map.set(key, entry);
    });
    return Array.from(map.values());
  }, [filteredDeals]);

  const dealsByStage = useMemo(() => {
    const stageOrder = ['Lead', 'Qualified', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'];
    const map = new Map<string, { stage: string; count: number; value: number }>();
    stageOrder.forEach((s) => map.set(s, { stage: s, count: 0, value: 0 }));
    filteredDeals.forEach((d) => {
      const curr = map.get(d.stage) || { stage: d.stage, count: 0, value: 0 };
      curr.count += 1;
      curr.value += d.value || 0;
      map.set(d.stage, curr);
    });
    return Array.from(map.values());
  }, [filteredDeals]);

  const teamPerformance = useMemo(() => {
    const map = new Map<string, { name: string; photoURL?: string; dealsWon: number; revenue: number; openValue: number; activities: number }>();
    members.forEach((m) => {
      map.set(m.userId, { name: m.displayName, photoURL: m.photoURL, dealsWon: 0, revenue: 0, openValue: 0, activities: 0 });
    });
    filteredDeals.forEach((d) => {
      const entry = map.get(d.ownerId) || { name: d.ownerName || 'Owner', dealsWon: 0, revenue: 0, openValue: 0, activities: 0 };
      if (d.stage.toLowerCase() === 'won') {
        entry.dealsWon += 1;
        entry.revenue += d.value || 0;
      } else if (d.stage.toLowerCase() !== 'lost') {
        entry.openValue += d.value || 0;
      }
      map.set(d.ownerId, entry);
    });
    filteredActivities.forEach((a) => {
      const entry = map.get(a.actorId);
      if (entry) entry.activities += 1;
    });
    return Array.from(map.values());
  }, [members, filteredDeals, filteredActivities]);

  const handleExport = () => {
    exportToCsv(`kestrel-dashboard-${dateRange}.csv`, [
      {
        Workspace: workspace?.name || 'Workspace',
        Range: dateRange,
        TotalContacts: metrics.totalContacts,
        TotalCompanies: metrics.totalCompanies,
        ActiveDeals: metrics.activeDeals,
        OpenPipelineValue: metrics.openPipelineValue,
        TotalRevenueWon: metrics.totalRevenue,
        ConversionRatePct: metrics.conversionRate,
        PendingTasks: metrics.pendingTasks,
        UpcomingMeetings: metrics.upcomingMeetings,
      },
    ]);
  };

  const kpiCards = [
    {
      label: 'Total Revenue (Won)',
      value: formatCurrency(metrics.totalRevenue, currency),
      sub: `${metrics.conversionRate}% win rate`,
      to: '/deals',
      icon: DollarSign,
      iconTone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-800',
    },
    {
      label: 'Open Opportunities',
      value: formatCurrency(metrics.openPipelineValue, currency),
      sub: `${metrics.activeDeals} active deals`,
      to: '/deals',
      icon: TrendingUp,
      iconTone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
      hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-800',
    },
    {
      label: 'Contacts & Companies',
      value: `${metrics.totalContacts} / ${metrics.totalCompanies}`,
      sub: 'Contacts / Companies',
      to: '/contacts',
      icon: Users,
      iconTone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
      hoverBorder: 'hover:border-sky-300 dark:hover:border-sky-800',
    },
    {
      label: 'Tasks & Meetings',
      value: `${metrics.pendingTasks} / ${metrics.upcomingMeetings}`,
      sub: 'Pending tasks / Meetings',
      to: '/tasks',
      icon: CalendarClock,
      iconTone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-800',
    },
  ];

  return (
    <AppShell
      breadcrumbs={[{ label: workspace?.name || 'Workspace' }, { label: 'Home' }]}
      actions={
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {(['7d', '30d', '90d', '12m', 'all'] as DateRange[]).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setDateRange(range)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  dateRange === range
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {range === 'all' ? 'All' : range.toUpperCase()}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => setCustomizeOpen(true)}>
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            Export
          </Button>
        </div>
      }
    >
      <div className="max-w-[1380px] mx-auto space-y-6">
        {/* Atmospheric Workspace Overview Header */}
        <div className="bg-gradient-to-r from-indigo-50/90 via-sky-50/70 to-emerald-50/50 dark:from-indigo-950/35 dark:via-slate-900 dark:to-emerald-950/20 border border-indigo-100/90 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Revenue & Relationship Overview
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Live database metrics for {workspace?.name || 'your workspace'}
              {workspace?.isDemo ? ' · Demo Workspace' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/deals">
              <Button size="sm">View Sales Pipeline</Button>
            </Link>
            <Link to="/reports">
              <Button variant="outline" size="sm">Analytics</Button>
            </Link>
          </div>
        </div>

        {/* 4 Color-Keyed KPI Metrics */}
        {widgets.kpis && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiCards.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Link
                  key={kpi.label}
                  to={kpi.to}
                  className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:shadow-xs transition-all duration-150 ${kpi.hoverBorder}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</div>
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${kpi.iconTone}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-2 tabular-nums font-mono">
                    {kpi.value}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">{kpi.sub}</div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Primary Charts Row */}
        {(widgets.revenueChart || widgets.stageChart) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {widgets.revenueChart && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Revenue & Pipeline by Month</h2>
                    <p className="text-xs text-slate-500">Closed-won revenue vs open pipeline value</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">Won</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-indigo-600 dark:text-indigo-400">Pipeline</span>
                  </div>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueByMonth}>
                      <defs>
                        <linearGradient id="dashPipelineGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="dashRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.03} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                      <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                      <Tooltip
                        formatter={(val: unknown) => formatCurrency(Number(val || 0), currency)}
                        contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="pipeline"
                        name="Open Pipeline"
                        stroke="#6366f1"
                        strokeWidth={2}
                        fill="url(#dashPipelineGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name="Won Revenue"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        fill="url(#dashRevenueGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {widgets.stageChart && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Sales Pipeline Overview</h2>
                    <p className="text-xs text-slate-500">Deal value distributed across pipeline stages</p>
                  </div>
                  <Link to="/deals" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                    Open Pipeline &rarr;
                  </Link>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dealsByStage}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="stage" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                      <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                      <Tooltip
                        formatter={(val: unknown) => formatCurrency(Number(val || 0), currency)}
                        contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Bar dataKey="value" name="Stage Value" radius={[6, 6, 0, 0]}>
                        {dealsByStage.map((entry) => (
                          <Cell key={entry.stage} fill={STAGE_COLOR_MAP[entry.stage] || '#6366f1'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Secondary Operational Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {widgets.tasksAndMeetings && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Upcoming Tasks & Meetings</h2>
                <Link to="/tasks" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">View all</Link>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled').slice(0, 5).length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No pending tasks or upcoming meetings.</p>
                ) : (
                  tasks
                    .filter((t) => t.status !== 'completed' && t.status !== 'cancelled')
                    .slice(0, 5)
                    .map((t) => (
                      <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{t.title}</div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {t.isMeeting ? 'Meeting' : 'Task'} · Due {t.dueDate || '—'}
                          </div>
                        </div>
                        <SemanticStatus status={t.priority} />
                      </div>
                    ))
                )}
              </div>
            </div>
          )}

          {widgets.recentActivities && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent Activities</h2>
                <Link to="/activities" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">Timeline</Link>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredActivities.slice(0, 5).length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No activities recorded in this timeframe.</p>
                ) : (
                  filteredActivities.slice(0, 5).map((act) => {
                    const style = ACTIVITY_STYLE[act.type] || {
                      bg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                      icon: ActivityIcon,
                    };
                    const ActIcon = style.icon;
                    return (
                      <div key={act.id} className="py-2.5 flex items-start gap-2.5">
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${style.bg}`}>
                          <ActIcon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm text-slate-900 dark:text-slate-100 truncate">{act.title}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {act.actorName} · {formatRelativeTime(act.occurredAt || act.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {widgets.recentContacts && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent Contacts</h2>
                <Link to="/contacts" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">Directory</Link>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredContacts.slice(0, 5).length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No contacts yet.</p>
                ) : (
                  filteredContacts.slice(0, 5).map((c) => (
                    <Link key={c.id} to={`/contacts/${c.id}`} className="py-2.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-md px-1 -mx-1 transition-colors">
                      <Avatar src={c.photoURL} name={c.fullName} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{c.fullName}</div>
                        <div className="text-xs text-slate-500 truncate">{c.companyName || c.email || formatShortDate(c.createdAt)}</div>
                      </div>
                      <SemanticStatus status={c.status} />
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Team Performance Table */}
        {widgets.teamPerformance && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Team Performance</h2>
              <span className="text-xs text-slate-500 tabular-nums">{teamPerformance.length} members</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="text-left font-medium px-5 py-2.5">Team Member</th>
                    <th className="text-right font-medium px-5 py-2.5">Deals Won</th>
                    <th className="text-right font-medium px-5 py-2.5">Won Revenue</th>
                    <th className="text-right font-medium px-5 py-2.5">Open Pipeline</th>
                    <th className="text-right font-medium px-5 py-2.5">Activities</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {teamPerformance.map((row, idx) => (
                    <tr key={idx} className="h-11 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-2 font-medium text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={row.photoURL} name={row.name} size="xs" />
                          <span>{row.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-2 text-right font-mono">{row.dealsWon}</td>
                      <td className="px-5 py-2 text-right font-mono font-medium text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(row.revenue, currency)}
                      </td>
                      <td className="px-5 py-2 text-right font-mono text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(row.openValue, currency)}
                      </td>
                      <td className="px-5 py-2 text-right font-mono">{row.activities}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="Customize Dashboard Widgets" maxWidth="max-w-sm">
        <div className="space-y-3">
          {(
            [
              ['kpis', 'KPI Summary Cards'],
              ['revenueChart', 'Revenue by Month Chart'],
              ['stageChart', 'Sales Pipeline by Stage'],
              ['tasksAndMeetings', 'Upcoming Tasks & Meetings'],
              ['recentActivities', 'Recent Activities Feed'],
              ['recentContacts', 'Recent Contacts'],
              ['teamPerformance', 'Team Performance Table'],
            ] as [keyof typeof DEFAULT_WIDGETS, string][]
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between py-1.5 text-sm cursor-pointer">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={widgets[key]}
                onChange={() => toggleWidget(key)}
                className="w-4 h-4 rounded border-slate-300"
              />
            </label>
          ))}
        </div>
      </Modal>
    </AppShell>
  );
}
