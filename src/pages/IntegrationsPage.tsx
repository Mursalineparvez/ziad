import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  KeyRound,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  Webhook,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button, Input, Modal, Select, SemanticStatus } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { apiService, type IntegrationCapabilities } from '@/src/services/apiService';
import { upsertIntegrationConfig } from '@/src/services/crmService';
import { formatRelativeTime, getFriendlyErrorMessage, isAdminRole } from '@/src/lib/utils';

export function IntegrationsPage() {
  const { user, profile, isDemoMode } = useAuth();
  const { workspace, activeWorkspaceId, currentRole, integrations } = useWorkspace();

  const [capabilities, setCapabilities] = useState<IntegrationCapabilities | null>(null);
  const [loadingCaps, setLoadingCaps] = useState(true);

  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookEvent, setWebhookEvent] = useState('deal_stage_changed');
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [testResult, setTestResult] = useState<{
    delivered: boolean;
    statusCode?: number;
    latencyMs?: number;
    error?: string;
  } | null>(null);

  const [guideProvider, setGuideProvider] = useState<'google_workspace' | 'slack' | 'zapier' | null>(null);

  const isAdmin = isAdminRole(currentRole);
  const actorName = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'User';

  const webhookConfig = integrations.find((i) => i.id === 'webhook' || i.provider === 'Custom Webhooks');

  const refreshCapabilities = async () => {
    setLoadingCaps(true);
    try {
      if (isDemoMode) {
        const health = await apiService.getPublicHealth();
        setCapabilities({
          gemini: { configured: health.geminiConfigured, model: 'gemini-4-hydrogen' },
          webhooks: { configured: true },
          googleWorkspace: { configured: false, requiredEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'] },
          slack: { configured: false, requiredEnvVars: ['SLACK_WEBHOOK_URL'] },
        });
      } else {
        const caps = await apiService.getIntegrationCapabilities();
        setCapabilities(caps);
      }
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Unable to check server integration status.'));
    } finally {
      setLoadingCaps(false);
    }
  };

  useEffect(() => {
    refreshCapabilities();
  }, [isDemoMode]);

  useEffect(() => {
    if (webhookConfig?.webhookUrl) {
      setWebhookUrl(webhookConfig.webhookUrl);
    }
  }, [webhookConfig?.webhookUrl]);

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !isAdmin) return;
    setSavingWebhook(true);
    try {
      await upsertIntegrationConfig(
        activeWorkspaceId,
        {
          id: 'webhook',
          provider: 'Custom Webhooks',
          status: webhookUrl.trim() ? 'configured' : 'disconnected',
          webhookUrl: webhookUrl.trim(),
          config: { subscribedEvent: webhookEvent },
        },
        { uid: user.uid, name: actorName }
      );
      toast.success('Webhook endpoint saved.');
      setWebhookModalOpen(false);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to save webhook configuration.'));
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleTestWebhook = async () => {
    const targetUrl = webhookUrl.trim() || webhookConfig?.webhookUrl || '';
    if (!targetUrl) {
      toast.error('Enter a valid HTTPS webhook URL first.');
      return;
    }
    setTestingWebhook(true);
    setTestResult(null);

    if (isDemoMode) {
      try {
        const parsed = new URL(targetUrl);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          throw new Error('Webhook URL must use HTTPS or HTTP.');
        }
        const simulated = { delivered: true, statusCode: 200, latencyMs: 42 };
        setTestResult(simulated);
        if (activeWorkspaceId && user && isAdmin) {
          await upsertIntegrationConfig(
            activeWorkspaceId,
            {
              id: 'webhook',
              provider: 'Custom Webhooks',
              status: 'connected',
              webhookUrl: targetUrl,
              config: { subscribedEvent: webhookEvent },
              lastSyncAt: new Date().toISOString(),
            },
            { uid: user.uid, name: actorName }
          );
        }
        toast.info('Demo sandbox simulated webhook check (HTTP 200). Sign in with Google or Email to send real HTTP requests.');
      } catch (err) {
        const msg = getFriendlyErrorMessage(err, 'Enter a valid webhook URL.');
        setTestResult({ delivered: false, error: msg });
        toast.error(msg);
      } finally {
        setTestingWebhook(false);
      }
      return;
    }

    try {
      const result = await apiService.dispatchWebhook({
        url: targetUrl,
        event: webhookEvent,
        payload: {
          workspaceId: activeWorkspaceId,
          workspaceName: workspace?.name,
          sample: true,
          triggeredBy: actorName,
        },
      });
      setTestResult(result);
      if (activeWorkspaceId && user && isAdmin) {
        await upsertIntegrationConfig(
          activeWorkspaceId,
          {
            id: 'webhook',
            provider: 'Custom Webhooks',
            status: result.delivered ? 'connected' : 'error',
            webhookUrl: targetUrl,
            config: { subscribedEvent: webhookEvent },
            lastSyncAt: new Date().toISOString(),
            lastError: result.delivered ? undefined : `HTTP ${result.statusCode || 'Error'}`,
          },
          { uid: user.uid, name: actorName }
        );
      }
      if (result.delivered) {
        toast.success(`Webhook delivered (HTTP ${result.statusCode} in ${result.latencyMs}ms).`);
      } else {
        toast.error(`Endpoint responded with HTTP ${result.statusCode}.`);
      }
    } catch (err) {
      const msg = getFriendlyErrorMessage(err, 'Webhook test failed.');
      setTestResult({ delivered: false, error: msg });
      if (activeWorkspaceId && user && isAdmin) {
        try {
          await upsertIntegrationConfig(
            activeWorkspaceId,
            {
              id: 'webhook',
              provider: 'Custom Webhooks',
              status: 'error',
              webhookUrl: targetUrl,
              lastError: msg,
            },
            { uid: user.uid, name: actorName }
          );
        } catch {
          // Do not mask primary webhook error if saving status also fails
        }
      }
      toast.error(msg);
    } finally {
      setTestingWebhook(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: workspace?.name || 'Workspace', to: '/dashboard' }, { label: 'Integrations' }]}
      actions={
        <Button variant="outline" size="sm" onClick={refreshCapabilities} disabled={loadingCaps}>
          <RefreshCw className={`w-3.5 h-3.5 ${loadingCaps ? 'animate-spin' : ''}`} />
          Refresh Status
        </Button>
      }
    >
      <div className="max-w-[1240px] mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Integrations & External APIs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Connect external webhooks, automation bridges, Google Workspace, Slack, and AI capabilities.
          </p>
        </div>

        {!isAdmin && (
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-400">
            Workspace Admins and Owners can modify integration credentials and outbound webhook endpoints.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* 1. Outbound Webhooks & REST APIs (Live SSRF-hardened backend dispatch) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center shrink-0">
                    <Webhook className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Webhooks & External REST APIs
                    </h2>
                    <div className="text-xs text-slate-500">Live SSRF-protected server dispatch</div>
                  </div>
                </div>
                <SemanticStatus status={webhookConfig?.status || 'configured'} />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Dispatch signed JSON event payloads to your own API endpoints, Make scenarios, or internal services whenever CRM events happen.
              </p>
              {webhookConfig?.webhookUrl && (
                <div className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 truncate">
                  {webhookConfig.webhookUrl}
                </div>
              )}
              {webhookConfig?.lastSyncAt && (
                <div className="text-xs text-slate-500">
                  Last tested {formatRelativeTime(webhookConfig.lastSyncAt)}
                  {webhookConfig.lastError ? ` · ${webhookConfig.lastError}` : ''}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {isAdmin && (
                <Button variant="outline" size="sm" onClick={() => setWebhookModalOpen(true)}>
                  Configure Endpoint
                </Button>
              )}
              {webhookConfig?.webhookUrl && (
                <Button size="sm" onClick={handleTestWebhook} disabled={testingWebhook}>
                  <Send className="w-3.5 h-3.5" />
                  {testingWebhook ? 'Dispatching...' : 'Send Test Event'}
                </Button>
              )}
            </div>
          </div>

          {/* 2. Gemini AI Insights */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-violet-50 dark:bg-violet-950/60 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      AI Revenue Intelligence
                    </h2>
                    <div className="text-xs text-slate-500">
                      Model: {capabilities?.gemini.model || 'gemini-4-hydrogen'}
                    </div>
                  </div>
                </div>
                <SemanticStatus status={capabilities?.gemini.configured ? 'connected' : 'disconnected'} />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Powers Contact & Deal executive briefs, B2B follow-up email drafting, and pipeline analytics coaching via server-side API routes.
              </p>
            </div>
            <div className="text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              {capabilities?.gemini.configured ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Server key detected (`GEMINI_API_KEY`). Active on Contact, Deal, and Report pages.</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Add `GEMINI_API_KEY` in environment Secrets to enable AI briefs and email drafts.</span>
                </>
              )}
            </div>
          </div>

          {/* 3. Google Workspace (Gmail, Calendar, Sheets) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Google Workspace (Gmail, Calendar, Sheets)
                    </h2>
                    <div className="text-xs text-slate-500">OAuth 2.0 Client Integration</div>
                  </div>
                </div>
                <SemanticStatus
                  status={capabilities?.googleWorkspace.configured ? 'configured' : 'disconnected'}
                />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Sync customer email threads from Gmail, mirror scheduled meetings with Google Calendar, and export custom lists to Google Sheets.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 font-mono">
                Env: {(capabilities?.googleWorkspace.requiredEnvVars || ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']).join(', ')}
              </span>
              <Button variant="outline" size="sm" onClick={() => setGuideProvider('google_workspace')}>
                Setup Guide
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* 4. Slack Notifications */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Slack Channel Alerts
                    </h2>
                    <div className="text-xs text-slate-500">Incoming Webhook Bridge</div>
                  </div>
                </div>
                <SemanticStatus status={capabilities?.slack.configured ? 'connected' : 'disconnected'} />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Post deal stage milestones, closed-won celebrations, and high-priority task alerts directly to team Slack channels.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 font-mono">
                Env: {(capabilities?.slack.requiredEnvVars || ['SLACK_WEBHOOK_URL']).join(', ')}
              </span>
              <Button variant="outline" size="sm" onClick={() => setGuideProvider('slack')}>
                Setup Guide
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* 5. Zapier */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4 md:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3 max-w-2xl">
                <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center shrink-0 mt-0.5">
                  <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Zapier & No-Code Connectors
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Connect Kestrel CRM to 6,000+ apps by pasting a Zapier Webhooks Catch Hook URL into the Custom Webhooks connector above.
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setGuideProvider('zapier')}>
                View Payload Schema
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Configure Webhook Modal */}
      <Modal
        open={webhookModalOpen}
        onClose={() => setWebhookModalOpen(false)}
        title="Configure Outbound Webhook"
        description="Server validates public DNS/HTTPS targets to prevent SSRF before dispatching events."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveWebhook} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Endpoint URL (HTTPS)
            </label>
            <Input
              type="url"
              required
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hooks.zapier.com/hooks/catch/..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Primary Event Trigger
            </label>
            <Select value={webhookEvent} onChange={(e) => setWebhookEvent(e.target.value)}>
              <option value="contact_created">contact_created</option>
              <option value="company_created">company_created</option>
              <option value="deal_created">deal_created</option>
              <option value="deal_stage_changed">deal_stage_changed</option>
              <option value="task_completed">task_completed</option>
            </Select>
          </div>

          {testResult && (
            <div
              className={`p-3 rounded-lg text-xs border ${
                testResult.delivered
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              }`}
            >
              {testResult.delivered
                ? `Delivered successfully: HTTP ${testResult.statusCode} in ${testResult.latencyMs}ms.`
                : `Delivery failed: ${testResult.error || `HTTP ${testResult.statusCode}`}`}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Button type="button" variant="outline" onClick={handleTestWebhook} disabled={testingWebhook}>
              <Send className="w-3.5 h-3.5" />
              {testingWebhook ? 'Testing...' : 'Send Test Payload'}
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setWebhookModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingWebhook}>
                {savingWebhook ? 'Saving...' : 'Save Configuration'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Setup Guide Modal */}
      <Modal
        open={guideProvider !== null}
        onClose={() => setGuideProvider(null)}
        title={
          guideProvider === 'google_workspace'
            ? 'Google Workspace Setup Guide'
            : guideProvider === 'slack'
            ? 'Slack Integration Setup Guide'
            : 'Zapier Webhook Payload Schema'
        }
        maxWidth="max-w-lg"
      >
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
          {guideProvider === 'google_workspace' && (
            <>
              <p>To enable real Gmail, Google Calendar, and Google Sheets synchronization:</p>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs">
                <li>Enable Gmail API, Google Calendar API, and Google Sheets API in Google Cloud Console.</li>
                <li>Configure your OAuth 2.0 Web Application client ID and authorized JavaScript origins.</li>
                <li>Add <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> in environment configuration.</li>
              </ol>
            </>
          )}
          {guideProvider === 'slack' && (
            <>
              <p>To stream CRM deal and task alerts to Slack:</p>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs">
                <li>Create a Slack App in your workspace and enable Incoming Webhooks.</li>
                <li>Select a target channel (e.g. <code>#revenue-deals</code>) and copy the generated webhook URL.</li>
                <li>Either set <code>SLACK_WEBHOOK_URL</code> in server secrets or paste the URL into Webhooks above.</li>
              </ol>
            </>
          )}
          {guideProvider === 'zapier' && (
            <>
              <p>Each outbound webhook request sends a JSON body formatted as:</p>
              <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto">
{`{
  "event": "deal_stage_changed",
  "timestamp": "2026-12-11T20:00:00.000Z",
  "data": {
    "workspaceId": "${activeWorkspaceId || 'ws_...'}",
    "dealId": "deal_...",
    "stage": "Negotiation",
    "value": 145000
  }
}`}
              </pre>
            </>
          )}
          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setGuideProvider(null)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
