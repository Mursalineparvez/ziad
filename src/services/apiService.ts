import { auth } from '@/src/lib/firebase';

async function getAuthHeaders(): Promise<HeadersInit> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with a Google or Email account to use server AI and outbound webhooks.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export interface AiBriefResponse {
  summary: string;
  risks: string[];
  nextActions: string[];
}

export interface AiEmailDraftResponse {
  subject: string;
  body: string;
}

export interface AiPipelineInsightsResponse {
  headline: string;
  observations: string[];
  actions: string[];
}

export interface IntegrationCapabilities {
  gemini: { configured: boolean; model: string };
  webhooks: { configured: boolean };
  googleWorkspace: { configured: boolean; requiredEnvVars: string[] };
  slack: { configured: boolean; requiredEnvVars: string[] };
}

export const apiService = {
  async generateBrief(params: {
    entityType: 'contact' | 'company' | 'deal';
    name: string;
    details: string;
    recentActivities?: string[];
  }): Promise<AiBriefResponse> {
    const res = await fetch('/api/ai/brief', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to generate brief.');
    return data;
  },

  async draftEmail(params: {
    recipientName: string;
    companyName?: string;
    goal: string;
    tone: 'concise' | 'warm' | 'executive';
    context?: string;
  }): Promise<AiEmailDraftResponse> {
    const res = await fetch('/api/ai/email-draft', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to draft email.');
    return data;
  },

  async analyzePipeline(params: {
    totalPipelineValue: number;
    weightedPipelineValue: number;
    winRate: number;
    stageBreakdown: { stage: string; count: number; value: number }[];
  }): Promise<AiPipelineInsightsResponse> {
    const res = await fetch('/api/ai/pipeline-insights', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to analyze pipeline.');
    return data;
  },

  async dispatchWebhook(params: {
    url: string;
    event: string;
    payload: Record<string, unknown>;
  }): Promise<{ delivered: boolean; statusCode?: number; latencyMs?: number; error?: string }> {
    const res = await fetch('/api/integrations/webhook-dispatch', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok && !data.delivered) {
      throw new Error(data.error || 'Webhook delivery failed.');
    }
    return data;
  },

  async getIntegrationCapabilities(): Promise<IntegrationCapabilities> {
    const res = await fetch('/api/integrations/capabilities', {
      headers: await getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load integration capabilities.');
    return data;
  },

  async getPublicHealth(): Promise<{ ok: boolean; geminiConfigured: boolean; timestamp: string }> {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to check server health.');
    return data;
  },

  demoPreviewBrief(params: {
    entityType: 'contact' | 'company' | 'deal';
    name: string;
    details: string;
    recentActivities?: string[];
  }): AiBriefResponse {
    const activityCount = params.recentActivities?.length || 0;
    const latest = params.recentActivities?.[0];
    return {
      summary: `[Demo Sandbox Preview] ${params.name} (${params.entityType}) has ${activityCount} recent timeline touchpoint${activityCount === 1 ? '' : 's'}. Context snapshot: ${params.details.slice(0, 140)}`,
      risks: [
        activityCount === 0
          ? 'No recent activities logged yet — schedule an initial discovery touchpoint.'
          : `Confirm next milestone date following latest touchpoint (${latest || 'recent update'}).`,
        'Sign in with Google or Email to run live Gemini AI intelligence against your real workspace.',
      ],
      nextActions: [
        `Send a concise check-in note referencing ${params.name}'s current priorities.`,
        'Assign a clear follow-up task with an explicit due date and owner.',
      ],
    };
  },

  demoPreviewEmailDraft(params: {
    recipientName: string;
    companyName?: string;
    goal: string;
    tone: 'concise' | 'warm' | 'executive';
  }): AiEmailDraftResponse {
    const firstName = params.recipientName.split(/\s+/)[0] || params.recipientName;
    const companyNote = params.companyName ? ` for ${params.companyName}` : '';
    const opening =
      params.tone === 'warm'
        ? `Hi ${firstName},\n\nHope your week is going well!`
        : params.tone === 'executive'
        ? `${firstName} —`
        : `Hi ${firstName},`;
    return {
      subject: `[Demo Preview] Next steps${companyNote}`,
      body: `${opening}\n\nFollowing up on our objective${companyNote}: ${params.goal.trim()}.\n\nWould Tuesday or Thursday work for a 20-minute sync to align on next steps?\n\nBest regards,\nKestrel Demo Workspace`,
    };
  },

  demoPreviewPipelineInsights(params: {
    totalPipelineValue: number;
    weightedPipelineValue: number;
    winRate: number;
    stageBreakdown: { stage: string; count: number; value: number }[];
  }): AiPipelineInsightsResponse {
    const topStage = [...params.stageBreakdown].sort((a, b) => b.value - a.value)[0];
    const totalDeals = params.stageBreakdown.reduce((sum, s) => sum + s.count, 0);
    return {
      headline: `[Demo Sandbox Preview] $${Math.round(params.weightedPipelineValue).toLocaleString()} weighted across ${totalDeals} pipeline deals (${params.winRate}% win rate).`,
      observations: [
        `Total open pipeline stands at $${Math.round(params.totalPipelineValue).toLocaleString()} with $${Math.round(params.weightedPipelineValue).toLocaleString()} probability-weighted.`,
        topStage
          ? `Highest value concentration is in "${topStage.stage}" (${topStage.count} deals totaling $${Math.round(topStage.value).toLocaleString()}).`
          : 'Add deals to stages to surface stage concentration analytics.',
        'Live Gemini AI analysis is available whenever you sign in with a Google or Email account.',
      ],
      actions: [
        topStage
          ? `Review deals in "${topStage.stage}" this week to validate close dates and stakeholder buy-in.`
          : 'Create and stage opportunities to track conversion velocity.',
        'Follow up on stalled deals with overdue next steps or missing economic buyers.',
      ],
    };
  },
};
