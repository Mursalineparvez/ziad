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
};
