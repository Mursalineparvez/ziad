import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns/promises';
import net from 'net';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Load Firebase projectId for ID token verification
let firebaseProjectId = '';
try {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    firebaseProjectId = String(raw.projectId || '');
  }
} catch {
  firebaseProjectId = '';
}

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email?: string;
    emailVerified?: boolean;
  };
}

// Simple sliding-window rate limiter per IP for API routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const bucket = rateBuckets.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || !firebaseProjectId) {
    res.status(401).json({ error: 'Invalid authentication context.' });
    return;
  }
  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${firebaseProjectId}`,
      audience: firebaseProjectId,
    });
    if (!payload.sub) {
      res.status(401).json({ error: 'Invalid token subject.' });
      return;
    }
    req.authUser = {
      uid: String(payload.sub),
      email: typeof payload.email === 'string' ? payload.email : undefined,
      emailVerified: Boolean(payload.email_verified),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    return (
      normalized === '::1' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80')
    );
  }
  return true;
}

async function validateWebhookUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http and https webhook URLs are supported.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Private or internal hostnames are not allowed.');
  }
  if (net.isIP(hostname) && isPrivateIp(hostname)) {
    throw new Error('Private IP addresses are not allowed.');
  }
  try {
    const resolved = await dns.lookup(hostname, { all: true });
    for (const entry of resolved) {
      if (isPrivateIp(entry.address)) {
        throw new Error('Target resolves to a restricted network address.');
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('restricted')) {
      throw err;
    }
    throw new Error('Could not resolve webhook hostname.');
  }
  return parsed;
}

const briefSchema = z.object({
  entityType: z.enum(['contact', 'company', 'deal']),
  name: z.string().min(1).max(200),
  details: z.string().max(4000),
  recentActivities: z.array(z.string().max(400)).max(15).optional(),
});

const emailDraftSchema = z.object({
  recipientName: z.string().min(1).max(160),
  companyName: z.string().max(160).optional(),
  goal: z.string().min(1).max(500),
  tone: z.enum(['concise', 'warm', 'executive']).default('concise'),
  context: z.string().max(3000).optional(),
});

const pipelineInsightsSchema = z.object({
  totalPipelineValue: z.number().min(0),
  weightedPipelineValue: z.number().min(0),
  winRate: z.number().min(0).max(100),
  stageBreakdown: z.array(
    z.object({
      stage: z.string().max(80),
      count: z.number().min(0),
      value: z.number().min(0),
    })
  ).max(20),
});

const webhookDispatchSchema = z.object({
  url: z.string().url().max(500),
  event: z.string().min(1).max(100),
  payload: z.record(z.string(), z.unknown()),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/integrations/capabilities', requireAuth, (_req, res) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      gemini: {
        configured: geminiConfigured,
        model: 'gemini-4-hydrogen',
      },
      webhooks: {
        configured: true,
      },
      googleWorkspace: {
        configured: Boolean(process.env.GOOGLE_CLIENT_ID),
        requiredEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
      },
      slack: {
        configured: Boolean(process.env.SLACK_WEBHOOK_URL),
        requiredEnvVars: ['SLACK_WEBHOOK_URL'],
      },
    });
  });

  app.post('/api/ai/brief', rateLimit(30, 60_000), requireAuth, async (req, res) => {
    const parsed = briefSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable AI briefs.',
      });
      return;
    }
    try {
      const { entityType, name, details, recentActivities } = parsed.data;
      const prompt = [
        `Generate a crisp CRM executive brief for this ${entityType}: ${name}.`,
        `Record details: ${details}`,
        recentActivities && recentActivities.length > 0
          ? `Recent timeline activities:\n- ${recentActivities.join('\n- ')}`
          : 'No recent activities logged yet.',
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an enterprise revenue operations analyst. Return concise, practical CRM insights grounded strictly in the provided record context.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Two-sentence executive summary.' },
              risks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Up to 3 concrete deal or relationship risks or gaps.',
              },
              nextActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Up to 3 concrete recommended follow-up actions.',
              },
            },
          },
        },
      });

      const rawText = (response.text || '{}').trim();
      const result = JSON.parse(rawText);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate brief.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/email-draft', rateLimit(30, 60_000), requireAuth, async (req, res) => {
    const parsed = emailDraftSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid email draft request.' });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable email drafting.',
      });
      return;
    }
    try {
      const { recipientName, companyName, goal, tone, context } = parsed.data;
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Recipient: ${recipientName}${companyName ? ` (${companyName})` : ''}\nTone: ${tone}\nGoal: ${goal}\nContext: ${context || 'Standard CRM follow-up'}`,
        config: {
          systemInstruction:
            'Draft a clear, authentic B2B CRM email without fluff or placeholders like [Your Name]. Keep paragraphs tight and actionable.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              body: { type: Type.STRING },
            },
          },
        },
      });
      const result = JSON.parse((response.text || '{}').trim());
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to draft email.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/pipeline-insights', rateLimit(20, 60_000), requireAuth, async (req, res) => {
    const parsed = pipelineInsightsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid pipeline metrics payload.' });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable pipeline insights.',
      });
      return;
    }
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this CRM pipeline snapshot:\n${JSON.stringify(parsed.data, null, 2)}`,
        config: {
          systemInstruction:
            'Provide 3 concise, data-backed sales pipeline observations and 2 priority coaching actions based strictly on the provided metrics.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              observations: { type: Type.ARRAY, items: { type: Type.STRING } },
              actions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze pipeline.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/integrations/webhook-dispatch', rateLimit(20, 60_000), requireAuth, async (req, res) => {
    const parsed = webhookDispatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid webhook dispatch payload.' });
      return;
    }
    try {
      const targetUrl = await validateWebhookUrl(parsed.data.url);
      const started = Date.now();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const upstream = await fetch(targetUrl.toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Kestrel-CRM-Webhook/1.0',
          },
          body: JSON.stringify({
            event: parsed.data.event,
            timestamp: new Date().toISOString(),
            data: parsed.data.payload,
          }),
          signal: controller.signal,
        });
        const latencyMs = Date.now() - started;
        res.json({
          delivered: upstream.ok,
          statusCode: upstream.status,
          latencyMs,
        });
      } finally {
        clearTimeout(timeout);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Webhook delivery failed.';
      res.status(400).json({ delivered: false, error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kestrel CRM server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
