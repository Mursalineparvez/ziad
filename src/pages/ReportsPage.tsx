import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, subDays, subMonths } from 'date-fns';
import { toast } from 'sonner';
import {
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  DollarSign,
  Download,
  Layers,
  Plus,
  Printer,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button, Input, Modal, Select, SemanticStatus } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { apiService, type AiPipelineInsightsResponse } from '@/src/services/apiService';
import { createSavedReport, deleteSavedReport } from '@/src/services/crmService';
import { canManage, canWrite, exportToCsv, formatCurrency, getFriendlyErrorMessage, toDate } from '@/src/lib/utils';
import type { SavedReport } from '@/src/types/crm';

type ReportMetric = SavedReport['metric'];
type ChartType = SavedReport['chartType'];
type DateRange = SavedReport['dateRange'];

const METRIC_OPTIONS: { id: ReportMetric; label: string; description: string }[] = [
  { id: 'revenue', label: 'Revenue & Forecast', description: 'Closed-won revenue, open pipeline, and weighted sales forecast by month' },
  { id: 'deals_by_stage', label: 'Pipeline & Deals by Stage', description: 'Deal count, total value, and conversion across pipeline stages' },
  { id: 'contacts_growth', label: 'Contacts Growth', description: 'New contacts acquired over time and lifecycle breakdown' },
  { id: 'company_growth', label: 'Company Growth', description: 'Target and customer organizations added by month' },
  { id: 'activities', label: 'Activity Reports', description: 'Logged calls, emails, meetings, notes, and deal updates' },
  { id: 'task_completion', label: 'Task Completion', description: 'Tasks by completion state and priority distribution' },
  { id: 'team_performance', label: 'Team Performance', description: 'Revenue won, open pipeline, and activity volume per owner' },
];

const CHART_COLORS = ['#4f46e5', '#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'];
const STAGE_BAR_COLORS: Record<string, string> = {
  Lead: '#64748b',
  Qualified: '#0ea5e9',
  'Meeting Scheduled': '#6366f1',
  'Proposal Sent': '#8b5cf6',
  Negotiation: '#f59e0b',
  Won: '#10b981',
  Lost: '#ef4444',
};

export function ReportsPage() {
  const { user, isDemoMode } = useAuth();
  const {
    workspace,
    activeWorkspaceId,
    currentRole,
    contacts,
    companies,
    deals,
    tasks,
    activities,
    members,
    reports,
  } = useWorkspace();

  const [metric, setMetric] = useState<ReportMetric>('revenue');
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [saveOpen, setSaveOpen] = useState(false);
  const [reportName, setReportName] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<AiPipelineInsightsResponse | null>(null);

  const editable = canWrite(currentRole);
  const manager = canManage(currentRole);
  const currency = workspace?.currency || 'USD';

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
  const filteredTasks = useMemo(() => tasks.filter((t) => inRange(t.createdAt || t.dueDate)), [tasks, cutoffDate]);

  const kpis = useMemo(() => {
    const wonDeals = filteredDeals.filter((d) => d.stage.toLowerCase() === 'won');
    const lostDeals = filteredDeals.filter((d) => d.stage.toLowerCase() === 'lost');
    const openDeals = filteredDeals.filter((d) => !['won', 'lost'].includes(d.stage.toLowerCase()));
    const wonValue = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0);
    const openValue = openDeals.reduce((sum, d) => sum + (d.value || 0), 0);
    const weightedForecast = openDeals.reduce((sum, d) => sum + ((d.value || 0) * (d.probability || 0)) / 100, 0);
    const closedTotal = wonDeals.length + lostDeals.length;
    const winRate = closedTotal > 0 ? Math.round((wonDeals.length / closedTotal) * 100) : 0;
    const completedTasks = filteredTasks.filter((t) => t.status === 'completed').length;
    const taskRate = filteredTasks.length > 0 ? Math.round((completedTasks / filteredTasks.length) * 100) : 0;

    return {
      wonValue,
      wonCount: wonDeals.length,
      lostCount: lostDeals.length,
      openValue,
      openCount: openDeals.length,
      weightedForecast,
      winRate,
      taskRate,
    };
  }, [filteredDeals, filteredTasks]);

  const chartData = useMemo(() => {
    const now = new Date();
    if (metric === 'revenue') {
      const map = new Map<string, { label: string; value: number; secondary: number; forecast: number }>();
      for (let i = 5; i >= 0; i--) {
        const m = subMonths(now, i);
        map.set(format(m, 'yyyy-MM'), { label: format(m, 'MMM yy'), value: 0, secondary: 0, forecast: 0 });
      }
      filteredDeals.forEach((d) => {
        const dt = toDate(d.expectedCloseDate) || toDate(d.createdAt) || now;
        const key = format(dt, 'yyyy-MM');
        const entry = map.get(key) || { label: format(dt, 'MMM yy'), value: 0, secondary: 0, forecast: 0 };
        if (d.stage.toLowerCase() === 'won') {
          entry.value += d.value || 0;
        } else if (d.stage.toLowerCase() !== 'lost') {
          entry.secondary += d.value || 0;
          entry.forecast += Math.round(((d.value || 0) * (d.probability || 0)) / 100);
        }
        map.set(key, entry);
      });
      return Array.from(map.values());
    }

    if (metric === 'deals_by_stage') {
      const map = new Map<string, { label: string; value: number; count: number }>();
      ['Lead', 'Qualified', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'].forEach((s) =>
        map.set(s, { label: s, value: 0, count: 0 })
      );
      filteredDeals.forEach((d) => {
        const cur = map.get(d.stage) || { label: d.stage, value: 0, count: 0 };
        cur.value += d.value || 0;
        cur.count += 1;
        map.set(d.stage, cur);
      });
      return Array.from(map.values());
    }

    if (metric === 'contacts_growth' || metric === 'company_growth') {
      const map = new Map<string, { label: string; value: number }>();
      for (let i = 5; i >= 0; i--) {
        const m = subMonths(now, i);
        map.set(format(m, 'yyyy-MM'), { label: format(m, 'MMM yy'), value: 0 });
      }
      const list = metric === 'contacts_growth' ? filteredContacts : filteredCompanies;
      list.forEach((item) => {
        const dt = toDate(item.createdAt) || now;
        const key = format(dt, 'yyyy-MM');
        const cur = map.get(key) || { label: format(dt, 'MMM yy'), value: 0 };
        cur.value += 1;
        map.set(key, cur);
      });
      return Array.from(map.values());
    }

    if (metric === 'activities') {
      const map = new Map<string, { label: string; value: number }>();
      ['call', 'email', 'meeting', 'note', 'task', 'deal_update'].forEach((t) =>
        map.set(t, { label: t.replace('_', ' '), value: 0 })
      );
      filteredActivities.forEach((a) => {
        const cur = map.get(a.type) || { label: a.type.replace('_', ' '), value: 0 };
        cur.value += 1;
        map.set(a.type, cur);
      });
      return Array.from(map.values());
    }

    if (metric === 'task_completion') {
      const map = new Map<string, { label: string; value: number }>([
        ['todo', { label: 'To Do', value: 0 }],
        ['in_progress', { label: 'In Progress', value: 0 }],
        ['completed', { label: 'Completed', value: 0 }],
        ['cancelled', { label: 'Cancelled', value: 0 }],
      ]);
      filteredTasks.forEach((t) => {
        const cur = map.get(t.status);
        if (cur) cur.value += 1;
      });
      return Array.from(map.values());
    }

    // team_performance
    const map = new Map<string, { label: string; value: number; secondary: number; count: number }>();
    members.forEach((m) => map.set(m.userId, { label: m.displayName, value: 0, secondary: 0, count: 0 }));
    filteredDeals.forEach((d) => {
      const cur = map.get(d.ownerId) || { label: d.ownerName || 'Owner', value: 0, secondary: 0, count: 0 };
      if (d.stage.toLowerCase() === 'won') {
        cur.value += d.value || 0;
        cur.count += 1;
      } else if (d.stage.toLowerCase() !== 'lost') {
        cur.secondary += d.value || 0;
      }
      map.set(d.ownerId, cur);
    });
    return Array.from(map.values());
  }, [metric, filteredDeals, filteredContacts, filteredCompanies, filteredActivities, filteredTasks, members]);

  const isCurrencyMetric = metric === 'revenue' || metric === 'deals_by_stage' || metric === 'team_performance';

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !reportName.trim()) return;
    setSaving(true);
    try {
      await createSavedReport(
        activeWorkspaceId,
        {
          name: reportName,
          metric,
          chartType,
          dateRange,
        },
        { uid: user.uid }
      );
      toast.success('Custom report saved.');
      setReportName('');
      setSaveOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save report.');
    } finally {
      setSaving(false);
    }
  };

  const handleAnalyzePipeline = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const stageMap = new Map<string, { stage: string; count: number; value: number }>();
      deals.forEach((d) => {
        const cur = stageMap.get(d.stage) || { stage: d.stage, count: 0, value: 0 };
        cur.count += 1;
        cur.value += d.value || 0;
        stageMap.set(d.stage, cur);
      });
      const payload = {
        totalPipelineValue: kpis.openValue,
        weightedPipelineValue: Math.round(kpis.weightedForecast),
        winRate: kpis.winRate,
        stageBreakdown: Array.from(stageMap.values()),
      };
      const result = isDemoMode
        ? apiService.demoPreviewPipelineInsights(payload)
        : await apiService.analyzePipeline(payload);
      setAiInsights(result);
    } catch (err) {
      setAiError(getFriendlyErrorMessage(err, 'Unable to generate pipeline insights.'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      `kestrel-report-${metric}-${dateRange}.csv`,
      chartData.map((row) => ({
        Dimension: row.label,
        PrimaryValue: row.value,
        ...(typeof (row as { secondary?: number }).secondary === 'number'
          ? { SecondaryValue: (row as { secondary?: number }).secondary }
          : {}),
        ...(typeof (row as { count?: number }).count === 'number'
          ? { Count: (row as { count?: number }).count }
          : {}),
      }))
    );
    toast.success('Report exported to CSV.');
  };

  const handleShareSummary = async () => {
    const activeMeta = METRIC_OPTIONS.find((m) => m.id === metric);
    const summary = [
      `${workspace?.name || 'Workspace'} — ${activeMeta?.label || metric} (${dateRange.toUpperCase()})`,
      `Won Revenue: ${formatCurrency(kpis.wonValue, currency)} (${kpis.wonCount} deals)`,
      `Open Pipeline: ${formatCurrency(kpis.openValue, currency)} (Weighted Forecast: ${formatCurrency(kpis.weightedForecast, currency)})`,
      `Win Rate: ${kpis.winRate}% | Task Completion: ${kpis.taskRate}%`,
      `Link: ${window.location.href}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      toast.success('Report summary and link copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Clipboard copy unavailable.');
    }
  };

  const activeMetricInfo = METRIC_OPTIONS.find((m) => m.id === metric) || METRIC_OPTIONS[0];

  return (
    <AppShell
      breadcrumbs={[{ label: workspace?.name || 'Workspace', to: '/dashboard' }, { label: 'Reports' }]}
      actions={
        <div className="flex items-center gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={handleShareSummary}>
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            Share
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" />
            Export PDF
          </Button>
          {editable && (
            <Button size="sm" onClick={() => setSaveOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Save Report
            </Button>
          )}
        </div>
      }
    >
      <div className="max-w-[1380px] mx-auto space-y-6">
        {/* Header & Controls */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Revenue & Relationship Analytics
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {activeMetricInfo.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRange)}
              className="w-36"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="12m">Last 12 months</option>
              <option value="all">All time</option>
            </Select>
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {(['bar', 'line', 'area', 'pie'] as ChartType[]).map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => setChartType(ct)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer transition-colors ${
                    chartType === ct
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {ct}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-slate-500">Closed Won Revenue</div>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <DollarSign className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1 text-emerald-700 dark:text-emerald-400">
              {formatCurrency(kpis.wonValue, currency)}
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              {kpis.wonCount} won · {kpis.lostCount} lost
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-slate-500">Open Pipeline</div>
              <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Layers className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1 text-indigo-700 dark:text-indigo-400">
              {formatCurrency(kpis.openValue, currency)}
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              {kpis.openCount} active opportunities
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-slate-500">Weighted Sales Forecast</div>
              <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1 text-sky-700 dark:text-sky-400">
              {formatCurrency(kpis.weightedForecast, currency)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Probability-adjusted</div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-slate-500">Conversion Rate</div>
              <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Target className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1 text-amber-700 dark:text-amber-400">{kpis.winRate}%</div>
            <div className="text-xs text-slate-500 mt-1">Closed deal win ratio</div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-slate-500">Task Completion</div>
              <div className="w-7 h-7 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1 text-violet-700 dark:text-violet-400">{kpis.taskRate}%</div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              {filteredTasks.length} tasks in period
            </div>
          </div>
        </div>

        {/* Report Selector + Main Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="space-y-4 print:hidden">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
              <div className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Standard Reports
              </div>
              <div className="space-y-0.5 mt-1">
                {METRIC_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMetric(item.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                      metric === item.id
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
              <div className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Saved Custom Reports
              </div>
              {reports.length === 0 ? (
                <p className="px-2 py-3 text-xs text-slate-500">
                  Save any chart configuration to revisit it with one click.
                </p>
              ) : (
                <div className="space-y-1 mt-1">
                  {reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setMetric(rep.metric);
                          setChartType(rep.chartType);
                          setDateRange(rep.dateRange);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {rep.name}
                        </div>
                        <div className="text-xs text-slate-500 capitalize">
                          {rep.chartType} · {rep.dateRange}
                        </div>
                      </button>
                      {(manager || rep.createdBy === user?.uid) && editable && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!activeWorkspaceId) return;
                            try {
                              await deleteSavedReport(activeWorkspaceId, rep.id);
                              toast.success('Saved report deleted.');
                            } catch (err) {
                              toast.error(getFriendlyErrorMessage(err, 'Failed to delete saved report.'));
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete saved report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    {activeMetricInfo.label}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Date range: {dateRange === 'all' ? 'All time' : dateRange.toUpperCase()}
                  </p>
                </div>
              </div>

              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'bar' ? (
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        stroke="#94a3b8"
                        tickFormatter={(v) => (isCurrencyMetric ? `$${Math.round(v / 1000)}k` : String(v))}
                      />
                      <Tooltip
                        formatter={(val: unknown) =>
                          isCurrencyMetric ? formatCurrency(Number(val || 0), currency) : String(val || 0)
                        }
                        contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Bar
                        dataKey="value"
                        name={metric === 'revenue' ? 'Won Revenue' : 'Primary'}
                        fill={metric === 'revenue' ? '#10b981' : '#4f46e5'}
                        radius={[6, 6, 0, 0]}
                      >
                        {metric === 'deals_by_stage' &&
                          chartData.map((entry, idx) => (
                            <Cell
                              key={idx}
                              fill={STAGE_BAR_COLORS[entry.label] || CHART_COLORS[idx % CHART_COLORS.length]}
                            />
                          ))}
                      </Bar>
                      {(metric === 'revenue' || metric === 'team_performance') && (
                        <Bar dataKey="secondary" name="Open Pipeline" fill="#6366f1" radius={[6, 6, 0, 0]} />
                      )}
                    </BarChart>
                  ) : chartType === 'line' ? (
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        stroke="#94a3b8"
                        tickFormatter={(v) => (isCurrencyMetric ? `$${Math.round(v / 1000)}k` : String(v))}
                      />
                      <Tooltip
                        formatter={(val: unknown) =>
                          isCurrencyMetric ? formatCurrency(Number(val || 0), currency) : String(val || 0)
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        name={metric === 'revenue' ? 'Won Revenue' : 'Primary'}
                        stroke={metric === 'revenue' ? '#10b981' : '#4f46e5'}
                        strokeWidth={2.5}
                        dot={{ r: 3.5 }}
                      />
                      {(metric === 'revenue' || metric === 'team_performance') && (
                        <Line type="monotone" dataKey="secondary" name="Open Pipeline" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 3.5 }} />
                      )}
                    </LineChart>
                  ) : chartType === 'area' ? (
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="reportPrimaryGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={metric === 'revenue' ? '#10b981' : '#4f46e5'} stopOpacity={0.32} />
                          <stop offset="95%" stopColor={metric === 'revenue' ? '#10b981' : '#4f46e5'} stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="reportSecondaryGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        stroke="#94a3b8"
                        tickFormatter={(v) => (isCurrencyMetric ? `$${Math.round(v / 1000)}k` : String(v))}
                      />
                      <Tooltip
                        formatter={(val: unknown) =>
                          isCurrencyMetric ? formatCurrency(Number(val || 0), currency) : String(val || 0)
                        }
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        name={metric === 'revenue' ? 'Won Revenue' : 'Primary'}
                        stroke={metric === 'revenue' ? '#10b981' : '#4f46e5'}
                        strokeWidth={2}
                        fill="url(#reportPrimaryGrad)"
                      />
                      {(metric === 'revenue' || metric === 'team_performance') && (
                        <Area
                          type="monotone"
                          dataKey="secondary"
                          name="Open Pipeline"
                          stroke="#6366f1"
                          strokeWidth={2}
                          fill="url(#reportSecondaryGrad)"
                        />
                      )}
                    </AreaChart>
                  ) : chartData.filter((d) => d.value > 0).length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-slate-500">
                      No positive segment values in the selected date range.
                    </div>
                  ) : (
                    <PieChart>
                      <Pie
                        data={chartData.filter((d) => d.value > 0)}
                        dataKey="value"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={112}
                        paddingAngle={2}
                        label={(entry) => String(entry.name || '')}
                      >
                        {chartData
                          .filter((d) => d.value > 0)
                          .map((entry, idx) => (
                            <Cell
                              key={idx}
                              fill={
                                metric === 'deals_by_stage'
                                  ? STAGE_BAR_COLORS[entry.label] || CHART_COLORS[idx % CHART_COLORS.length]
                                  : CHART_COLORS[idx % CHART_COLORS.length]
                              }
                            />
                          ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: unknown) =>
                          isCurrencyMetric ? formatCurrency(Number(val || 0), currency) : String(val || 0)
                        }
                      />
                    </PieChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Breakdown Table */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Data Breakdown</h3>
                <span className="text-xs text-slate-500 tabular-nums">{chartData.length} segments</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-5 py-2.5">Segment</th>
                      <th className="text-right font-medium px-5 py-2.5">
                        {isCurrencyMetric ? 'Won / Value' : 'Count'}
                      </th>
                      {(metric === 'revenue' || metric === 'team_performance') && (
                        <th className="text-right font-medium px-5 py-2.5">Open Pipeline</th>
                      )}
                      {metric === 'deals_by_stage' && (
                        <th className="text-right font-medium px-5 py-2.5">Deals</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {chartData.map((row, i) => (
                      <tr key={i} className="h-10 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-2 font-medium text-slate-900 dark:text-slate-100 capitalize">
                          {row.label}
                        </td>
                        <td className="px-5 py-2 text-right font-mono">
                          {isCurrencyMetric ? formatCurrency(row.value, currency) : row.value}
                        </td>
                        {(metric === 'revenue' || metric === 'team_performance') && (
                          <td className="px-5 py-2 text-right font-mono">
                            {formatCurrency((row as { secondary?: number }).secondary || 0, currency)}
                          </td>
                        )}
                        {metric === 'deals_by_stage' && (
                          <td className="px-5 py-2 text-right font-mono">
                            {(row as { count?: number }).count || 0}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Gemini AI Pipeline Insights */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Executive Pipeline Analysis
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Server-side AI diagnostic grounded on live workspace deals and conversion rates.
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={handleAnalyzePipeline} disabled={aiLoading}>
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? 'Analyzing...' : 'Analyze Pipeline'}
                </Button>
              </div>

              {aiError && (
                <div className="mt-4 p-3 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300">
                  {aiError}
                </div>
              )}

              {aiInsights && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {aiInsights.headline}
                    </span>
                    <SemanticStatus status="success" />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Observations</div>
                      <ul className="space-y-1.5 text-slate-600 dark:text-slate-400 list-disc pl-4">
                        {aiInsights.observations.map((obs, idx) => (
                          <li key={idx}>{obs}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Recommended Actions</div>
                      <ul className="space-y-1.5 text-slate-600 dark:text-slate-400 list-disc pl-4">
                        {aiInsights.actions.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title="Save Custom Report" maxWidth="max-w-md">
        <form onSubmit={handleSaveReport} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Report Name
            </label>
            <Input
              required
              autoFocus
              value={reportName}
              onChange={(e) => setReportName(e.target.value)}
              placeholder="Q4 Executive Pipeline Breakdown"
            />
          </div>
          <div className="text-xs text-slate-500">
            Saves metric <strong>{activeMetricInfo.label}</strong> ({chartType} chart, range: {dateRange}).
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Report'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
