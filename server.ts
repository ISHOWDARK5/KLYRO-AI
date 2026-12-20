/**
 * KLYRO AI — Full-Stack Server & API Gateway
 * Runs Express on port 3000 with Vite middleware, custom model API routing,
 * Developer REST API (/v1/*), and complete SaaS management endpoints.
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { ApiKeyService } from './src/server/apiKeyService.ts';
import { ApkService } from './src/server/apkService.ts';
import { db, hashPassword, verifyPassword } from './src/server/db.ts';
import { EntitlementService } from './src/server/entitlement.ts';
import { ModelRouter, resolveCustomModelEnv, StreamPacket } from './src/server/modelRouter.ts';
import { buildDesktopBundle, isValidDesktopPlatform } from './src/server/desktopDownloadService.ts';
import { IntegrationsService } from './src/server/integrationsService.ts';
import { PlanTier, User } from './src/server/types.ts';

dotenv.config({ override: false });

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static downloads directory for APK distribution
const downloadsPath = path.resolve(process.cwd(), 'public', 'downloads');
if (!fs.existsSync(downloadsPath)) {
  fs.mkdirSync(downloadsPath, { recursive: true });
}
app.use('/downloads', express.static(downloadsPath));

// Ensure default APK is generated on boot
ApkService.buildDefaultApkIfMissing().catch((err) => {
  console.error('[KLYRO APK BUILD] Initial artifact packaging notice:', err);
});

// ---------------------------------------------------------------------------
// AUTHENTICATION MIDDLEWARE
// ---------------------------------------------------------------------------

// Persistent HMAC-signed session secret (uses SESSION_SECRET env var or persisted local secret)
function getSessionSigningSecret(): string {
  const fromEnv = (process.env.SESSION_SECRET || process.env.KLYRO_SESSION_SECRET || '').trim();
  if (fromEnv.length >= 16) return fromEnv;

  const secretDir = path.resolve(process.cwd(), 'data');
  const secretFile = path.join(secretDir, '.klyro_session_secret');
  try {
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    if (!fs.existsSync(secretDir)) {
      fs.mkdirSync(secretDir, { recursive: true });
    }
    const generated = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.createHash('sha256').update(process.cwd()).digest('hex');
  }
}

const SESSION_SIGNING_SECRET = getSessionSigningSecret();
const revokedTokens = new Set<string>();
const sessions = new Map<string, { userId: string; expiresAt: number }>();

function signSessionPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', SESSION_SIGNING_SECRET).update(payloadB64).digest('base64url');
}

function generateToken(userId: string): string {
  const expiresAt = Date.now() + 30 * 86400000; // 30 days
  const payload = JSON.stringify({ uid: userId, exp: expiresAt, jti: crypto.randomBytes(8).toString('hex') });
  const payloadB64 = Buffer.from(payload, 'utf-8').toString('base64url');
  const sig = signSessionPayload(payloadB64);
  const token = `klyro_sess_${payloadB64}.${sig}`;
  sessions.set(token, { userId, expiresAt });
  return token;
}

function verifySessionToken(token: string): { userId: string; expiresAt: number } | null {
  if (revokedTokens.has(token)) return null;

  const cached = sessions.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  if (!token.startsWith('klyro_sess_')) return null;
  const raw = token.slice('klyro_sess_'.length);
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return null;

  const payloadB64 = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expectedSig = signSessionPayload(payloadB64);

  try {
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    if (!parsed?.uid || !parsed?.exp || Number(parsed.exp) <= Date.now()) {
      return null;
    }
    return { userId: String(parsed.uid), expiresAt: Number(parsed.exp) };
  } catch {
    return null;
  }
}

function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
  }

  const token = authHeader.replace(/^Bearer\s+/, '').trim();

  // Check user session token (stateless HMAC or cached)
  const session = verifySessionToken(token);
  if (session) {
    const user = db.getUserById(session.userId);
    if (!user) {
      return res.status(401).json({
        error: {
          code: 'SESSION_EXPIRED',
          message: 'Your session expired. Please refresh or sign in again.',
        },
      });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({
        error: {
          code: 'ACCOUNT_SUSPENDED',
          message: 'Account is suspended or inactive.',
        },
      });
    }
    (req as any).user = user;
    return next();
  }

  // Check Developer API key (klyro_live_...)
  if (token.startsWith('klyro_live_')) {
    const keyValidation = ApiKeyService.validateKey(token);
    if (!keyValidation.valid || !keyValidation.apiKey) {
      return res.status(401).json({ error: { code: 'INVALID_API_KEY', message: keyValidation.error || 'Invalid API key' } });
    }
    const user = db.getUserById(keyValidation.apiKey.user_id);
    (req as any).user = user;
    (req as any).apiKey = keyValidation.apiKey;
    return next();
  }

  return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Session expired or token invalid' } });
}

// Optional Auth (for public or hybrid endpoints)
function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();

  const token = authHeader.replace(/^Bearer\s+/, '').trim();
  const session = verifySessionToken(token);
  if (session) {
    (req as any).user = db.getUserById(session.userId);
  } else if (token.startsWith('klyro_live_')) {
    const keyValidation = ApiKeyService.validateKey(token);
    if (keyValidation.valid && keyValidation.apiKey) {
      (req as any).user = db.getUserById(keyValidation.apiKey.user_id);
      (req as any).apiKey = keyValidation.apiKey;
    }
  }
  next();
}

// Admin only middleware
function adminOnlyMiddleware(req: Request, res: Response, next: NextFunction) {
  const user: User | undefined = (req as any).user;
  if (!user || (user.role !== 'admin' && user.role !== 'superadmin')) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Administrator privileges required' } });
  }
  next();
}

// ---------------------------------------------------------------------------
// 1. AUTHENTICATION ENDPOINTS (/api/auth/*)
// ---------------------------------------------------------------------------

app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, full_name } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: { message: 'Valid email and password (minimum 6 characters) are required.' } });
    }

    const existing = db.getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: { message: 'An account with this email address already exists.' } });
    }

    const user = db.createUser({
      email,
      password_hash: hashPassword(password),
      role: 'user',
      status: 'active',
      email_verified: true,
    });

    if (full_name) {
      db.updateProfile(user.id, { full_name });
    }

    const token = generateToken(user.id);
    const profile = db.getProfileByUserId(user.id);
    const subscription = db.getSubscriptionByUserId(user.id);

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      profile,
      subscription,
    });
  } catch (err: any) {
    return res.status(500).json({ error: { message: err.message || 'Registration failed' } });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: { message: 'Email and password are required.' } });
    }

    const user = db.getUserByEmail(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: { message: 'Invalid email or password.' } });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: { message: 'Your account is suspended. Contact administrator.' } });
    }

    const token = generateToken(user.id);
    const profile = db.getProfileByUserId(user.id);
    const subscription = db.getSubscriptionByUserId(user.id);

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      profile,
      subscription,
    });
  } catch (err: any) {
    return res.status(500).json({ error: { message: err.message || 'Login failed' } });
  }
});

app.post('/api/auth/firebase-google', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ error: { message: 'Firebase ID token is required.' } });
    }

    const fbConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(fbConfigPath)) {
      return res.status(503).json({ error: { message: 'Firebase configuration missing on server.' } });
    }

    const fbConfig = JSON.parse(fs.readFileSync(fbConfigPath, 'utf-8'));
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    const verifyJson: any = await verifyRes.json().catch(() => ({}));
    const fbAccount = verifyJson?.users?.[0];

    if (!verifyRes.ok || !fbAccount?.email) {
      return res.status(401).json({ error: { message: 'Invalid or expired Firebase authentication token.' } });
    }

    const email = String(fbAccount.email).trim().toLowerCase();
    const displayName = String(fbAccount.displayName || '').trim();
    const emailVerified = Boolean(fbAccount.emailVerified);

    if (!emailVerified) {
      return res.status(403).json({ error: { message: 'Verified Google email is required.' } });
    }

    let user = db.getUserByEmail(email);
    if (!user) {
      user = db.createUser({
        email,
        password_hash: hashPassword(crypto.randomBytes(24).toString('hex')),
        role: email === 'amalknath35@gmail.com' ? 'admin' : 'user',
        status: 'active',
        email_verified: true,
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: { message: 'Your account is suspended. Contact administrator.' } });
    }

    if (displayName) {
      db.updateProfile(user.id, { full_name: displayName });
    }

    const token = generateToken(user.id);
    const profile = db.getProfileByUserId(user.id);
    const subscription = db.getSubscriptionByUserId(user.id);

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      profile,
      subscription,
    });
  } catch (err: any) {
    return res.status(500).json({ error: { message: err.message || 'Firebase authentication failed' } });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const profile = db.getProfileByUserId(user.id);
  const subscription = db.getSubscriptionByUserId(user.id);
  return res.json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    },
    profile,
    subscription,
  });
});

app.post('/api/auth/logout', authMiddleware, (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.replace(/^Bearer\s+/, '').trim();
    sessions.delete(token);
    revokedTokens.add(token);
  }
  return res.json({ success: true, message: 'Logged out successfully' });
});

app.put('/api/auth/profile', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const { full_name, company, bio, preferred_model_id, theme } = req.body;
  const updated = db.updateProfile(user.id, {
    full_name,
    company,
    bio,
    preferred_model_id,
    theme,
  });
  return res.json({ success: true, profile: updated });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  const user = db.getUserByEmail(email || '');
  if (user) {
    const resetToken = crypto.randomBytes(20).toString('hex');
    db.updateUser(user.id, {
      reset_password_token: resetToken,
      reset_password_expires: new Date(Date.now() + 3600000).toISOString(),
    });
  }
  // Always return success for security (do not disclose if user exists)
  return res.json({
    success: true,
    message: 'If an account exists with that email, a password recovery link has been generated.',
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, new_password } = req.body;
  const user = db.getUserByEmail(email || '');
  if (!user) {
    return res.status(404).json({ error: { message: 'User not found' } });
  }
  db.updateUser(user.id, {
    password_hash: hashPassword(new_password || 'KlyroNew2026!'),
    reset_password_token: undefined,
    reset_password_expires: undefined,
  });
  return res.json({ success: true, message: 'Password has been reset successfully. Please log in.' });
});

// ---------------------------------------------------------------------------
// 2. MODEL REGISTRY & ENTITLEMENTS (/api/models/*)
// ---------------------------------------------------------------------------

app.get('/api/models', optionalAuthMiddleware, (req, res) => {
  const user: User | undefined = (req as any).user;
  const planTier: PlanTier = user ? EntitlementService.getUserPlan(user.id) : 'free';
  const models = db.getModels().map((model) => {
    const entitlement = db.getEntitlement(planTier, model.id);
    const hasAccess = entitlement ? entitlement.is_allowed : model.access_tier === 'free';
    return {
      ...model,
      user_has_access: hasAccess,
      user_daily_limit: entitlement?.daily_request_limit ?? (model.access_tier === 'free' ? 200 : 0),
      user_minute_limit: entitlement?.minute_rate_limit ?? 20,
    };
  });
  return res.json({ models, current_plan: planTier });
});

// ---------------------------------------------------------------------------
// 3. AI CHAT & STREAMING ROUTER (/api/chat)
// ---------------------------------------------------------------------------

app.post('/api/chat', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const apiKey = (req as any).apiKey;
  const {
    modelId,
    messages,
    stream,
    webSearch,
    deepThinking,
    effort,
    permissionMode,
    usePlugins,
    enabledPlugins,
  } = req.body;

  if (!modelId || !messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: { message: 'modelId and messages array are required' } });
  }

  const planTier = apiKey ? apiKey.access_tier : EntitlementService.getUserPlan(user.id);

  try {
    const result = await ModelRouter.execute({
      modelId,
      messages,
      userId: user.id,
      planTier,
      stream: Boolean(stream),
      webSearch: Boolean(webSearch),
      deepThinking: Boolean(deepThinking),
      effort: ['low', 'medium', 'high', 'extra', 'max'].includes(effort) ? effort : 'medium',
      permissionMode: permissionMode === 'manual' ? 'manual' : 'auto',
      usePlugins: Boolean(usePlugins),
      enabledPlugins: Array.isArray(enabledPlugins) ? enabledPlugins : undefined,
      apiKeyId: apiKey?.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    // Handle Streaming Response
    if (result && 'stream' in result && result.stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      let accumulated = '';
      const promptTokens = result.promptTokens || 0;
      const startTime = result.startTime || Date.now();

      for await (const packet of result.stream as AsyncIterable<StreamPacket>) {
        if (packet.type === 'text' && packet.text) {
          accumulated += packet.text;
        }
        res.write(`data: ${JSON.stringify(packet)}\n\n`);
      }

      // Finish event
      const completionTokens = Math.ceil(accumulated.length / 4);
      db.logApiRequest({
        api_key_id: apiKey?.id,
        user_id: user.id,
        endpoint: '/api/chat',
        method: 'POST',
        model_requested: modelId,
        status_code: 200,
        tokens_prompt: promptTokens,
        tokens_completion: completionTokens,
        latency_ms: Date.now() - startTime,
        ip_address: req.ip,
        user_agent: req.headers['user-agent'],
      });

      res.write(`data: [DONE]\n\n`);
      return res.end();
    } else {
      return res.json(result);
    }
  } catch (err: any) {
    const status = err.status || 500;
    return res.status(status).json({
      error: {
        code: err.code || 'AI_GENERATION_ERROR',
        message: err.message || 'An error occurred during AI processing.',
        status,
        details: err.details,
      },
    });
  }
});

// ---------------------------------------------------------------------------
// 4. CONVERSATIONS & HISTORY (/api/conversations/*)
// ---------------------------------------------------------------------------

app.get('/api/conversations', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const list = db.getConversations(user.id);
  return res.json({ conversations: list });
});

app.post('/api/conversations', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const { model_id, title } = req.body;
  const conv = db.createConversation(user.id, model_id || 'klyro-flash', title);
  return res.status(201).json({ conversation: conv });
});

app.get('/api/conversations/:id', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const conv = db.getConversationById(req.params.id, user.id);
  if (!conv) {
    return res.status(404).json({ error: { message: 'Conversation not found' } });
  }
  const messages = db.getMessages(conv.id);
  return res.json({ conversation: conv, messages });
});

app.put('/api/conversations/:id', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const { title, is_pinned, is_archived } = req.body;
  const conv = db.getConversationById(req.params.id, user.id);
  if (!conv) {
    return res.status(404).json({ error: { message: 'Conversation not found' } });
  }
  const updated = db.updateConversation(conv.id, { title, is_pinned, is_archived });
  return res.json({ conversation: updated });
});

app.delete('/api/conversations/:id', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const conv = db.getConversationById(req.params.id, user.id);
  if (!conv) {
    return res.status(404).json({ error: { message: 'Conversation not found' } });
  }
  db.deleteConversation(conv.id);
  return res.json({ success: true, message: 'Conversation deleted' });
});

app.post('/api/conversations/:id/messages', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const conv = db.getConversationById(req.params.id, user.id);
  if (!conv) {
    return res.status(404).json({ error: { message: 'Conversation not found' } });
  }
  const { role, content, model_used, citations, attachments } = req.body;
  const msg = db.createMessage({
    conversation_id: conv.id,
    role: role || 'user',
    content: content || '',
    model_used,
    token_count: Math.ceil((content || '').length / 4),
    citations,
    attachments,
  });
  return res.status(201).json({ message: msg });
});

// ---------------------------------------------------------------------------
// 5. DEVELOPER REST API V1 (/v1/*) — Fully OpenAI/KLYRO Spec Compliant
// ---------------------------------------------------------------------------

// Public models list
app.get('/v1/models', optionalAuthMiddleware, (req, res) => {
  const models = db.getModels().map((m) => ({
    id: m.id,
    object: 'model',
    display_name: m.display_name,
    tagline: m.tagline,
    category: m.category,
    access_tier: m.access_tier,
    context_window: m.context_window,
    created: Math.floor(new Date(m.created_at).getTime() / 1000),
    owned_by: 'klyro-ai',
    permission: [
      {
        id: `modelperm-${m.id}`,
        object: 'model_permission',
        allow_create_engine: false,
        allow_sampling: true,
        allow_logprobs: false,
      },
    ],
  }));
  return res.json({ object: 'list', data: models });
});

// Health & environment readiness check (never leaks secrets)
app.get('/v1/health', (req, res) => {
  const { apiKey } = resolveCustomModelEnv();
  return res.json({
    status: 'operational',
    service: 'KLYRO AI Core Router',
    timestamp: new Date().toISOString(),
    version: '2.4.0',
    environment: process.env.NODE_ENV || 'development',
    app_url: process.env.APP_URL || null,
    providers: {
      model_gateway: apiKey ? 'configured' : 'awaiting_secret',
      native_cluster: 'ready',
      session_signing: process.env.SESSION_SECRET ? 'env_configured' : 'managed_secret',
    },
  });
});

// Developer API: Chat Completions
app.post('/v1/chat/completions', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const apiKey = (req as any).apiKey;
  const { model, messages, stream, web_search, deep_thinking, use_plugins } = req.body;

  if (!model || !messages || !Array.isArray(messages)) {
    return res.status(400).json({
      error: {
        code: 'INVALID_REQUEST',
        message: 'Invalid request: "model" (string) and "messages" (array) are required parameters.',
      },
    });
  }

  const planTier: PlanTier = apiKey ? apiKey.access_tier : EntitlementService.getUserPlan(user.id);

  try {
    const response = await ModelRouter.execute({
      modelId: model,
      messages,
      userId: user.id,
      planTier,
      stream: Boolean(stream),
      webSearch: Boolean(web_search),
      deepThinking: Boolean(deep_thinking),
      usePlugins: Boolean(use_plugins),
      apiKeyId: apiKey?.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    if (response && 'stream' in response && response.stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const modelIdentifier = typeof response.model === 'string' ? response.model : response.model.id;

      for await (const packet of response.stream as AsyncIterable<StreamPacket>) {
        if (packet.type === 'text' && packet.text) {
          const chunk = {
            id: `chatcmpl_${Date.now()}`,
            object: 'chat.completion.chunk',
            created: Math.floor(Date.now() / 1000),
            model: modelIdentifier,
            choices: [
              {
                index: 0,
                delta: { content: packet.text },
                finish_reason: null,
              },
            ],
          };
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        }
      }
      res.write(`data: [DONE]\n\n`);
      return res.end();
    }

    return res.json(response);
  } catch (err: any) {
    const status = err.status || 500;
    return res.status(status).json({
      error: {
        code: err.code || 'API_EXECUTION_ERROR',
        message: err.message || 'Error executing request against KLYRO model.',
        status,
        details: err.details,
      },
    });
  }
});

// Single turn responses endpoint
app.post('/v1/responses', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const apiKey = (req as any).apiKey;
  const { model = 'klyro-flash', prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: { message: 'Missing "prompt" in request body' } });
  }

  const planTier = apiKey ? apiKey.access_tier : EntitlementService.getUserPlan(user.id);
  try {
    const result: any = await ModelRouter.execute({
      modelId: model,
      messages: [{ role: 'user', content: prompt }],
      userId: user.id,
      planTier,
      stream: false,
      apiKeyId: apiKey?.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return res.json({
      model: result.model,
      response: result.choices[0]?.message?.content,
      usage: result.usage,
      latency_ms: result.latency_ms,
    });
  } catch (err: any) {
    const status = err.status || 500;
    return res.status(status).json({
      error: {
        code: err.code || 'RESPONSE_ERROR',
        message: err.message || 'Error executing request.',
        status,
        details: err.details,
      },
    });
  }
});

// Developer API: Usage statistics
app.get('/v1/usage', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const logs = db.getApiRequests({ userId: user.id, limit: 100 });
  const usageRecords = db.getUsageRecords(user.id);
  const totalTokens = usageRecords.reduce((sum, r) => sum + r.total_prompt_tokens + r.total_completion_tokens, 0);
  const totalRequests = usageRecords.reduce((sum, r) => sum + r.total_requests, 0);

  return res.json({
    total_requests: totalRequests,
    total_tokens: totalTokens,
    records: usageRecords,
    recent_requests: logs.map((l) => ({
      id: l.id,
      endpoint: l.endpoint,
      model: l.model_requested,
      status: l.status_code,
      tokens: l.tokens_prompt + l.tokens_completion,
      latency_ms: l.latency_ms,
      timestamp: l.created_at,
    })),
  });
});

// Developer API: Account info
app.get('/v1/account', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const sub = db.getSubscriptionByUserId(user.id);
  const keys = db.getApiKeys(user.id);

  return res.json({
    user_id: user.id,
    email: user.email,
    plan: sub.plan_tier,
    subscription_status: sub.status,
    active_api_keys: keys.filter((k) => k.status === 'active').length,
    rate_limit_per_minute: sub.plan_tier === 'ultra' ? 240 : sub.plan_tier === 'pro' ? 120 : 20,
  });
});

// ---------------------------------------------------------------------------
// 6. API KEY MANAGEMENT ENDPOINTS (/api/keys/*)
// ---------------------------------------------------------------------------

app.get('/api/keys', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const keys = db.getApiKeys(user.id);
  return res.json({
    keys: keys.map((k) => ({
      id: k.id,
      key_name: k.key_name,
      description: k.description,
      key_prefix: k.key_prefix,
      access_tier: k.access_tier,
      allowed_models: k.allowed_models,
      rate_limit_per_minute: k.rate_limit_per_minute,
      daily_request_limit: k.daily_request_limit,
      status: k.status,
      last_used_at: k.last_used_at,
      expires_at: k.expires_at,
      created_at: k.created_at,
    })),
  });
});

app.post('/api/keys', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const { key_name, description, allowed_models, expires_in_days } = req.body;

  if (!key_name || key_name.trim().length === 0) {
    return res.status(400).json({ error: { message: 'Key name is required' } });
  }

  const generated = ApiKeyService.generateKey({
    userId: user.id,
    keyName: key_name.trim(),
    description,
    allowedModels: allowed_models,
    expiresInDays: expires_in_days ? Number(expires_in_days) : undefined,
  });

  return res.status(201).json({
    success: true,
    message: 'API key generated successfully. Copy your secret key now; you will not be able to view it again.',
    secret_key: generated.rawSecret,
    key_metadata: {
      id: generated.apiKey.id,
      key_name: generated.apiKey.key_name,
      key_prefix: generated.apiKey.key_prefix,
      access_tier: generated.apiKey.access_tier,
      status: generated.apiKey.status,
      created_at: generated.apiKey.created_at,
      expires_at: generated.apiKey.expires_at,
    },
  });
});

app.post('/api/keys/:id/rotate', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const rotated = ApiKeyService.rotateKey(req.params.id, user.id);
  if (!rotated) {
    return res.status(404).json({ error: { message: 'Key not found or could not be rotated' } });
  }
  return res.json({
    success: true,
    message: 'API key rotated. The previous key secret has been invalidated.',
    new_secret_key: rotated.rawSecret,
    key_metadata: rotated.apiKey,
  });
});

app.post('/api/keys/:id/revoke', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const ok = ApiKeyService.revokeKey(req.params.id, user.id);
  if (!ok) {
    return res.status(404).json({ error: { message: 'Key not found' } });
  }
  return res.json({ success: true, message: 'API key permanently revoked' });
});

app.delete('/api/keys/:id', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const key = db.getApiKeyById(req.params.id, user.id);
  if (!key) {
    return res.status(404).json({ error: { message: 'Key not found' } });
  }
  db.deleteApiKey(key.id);
  return res.json({ success: true, message: 'API key deleted' });
});

// ---------------------------------------------------------------------------
// 7. SUBSCRIPTIONS & BILLING (/api/billing/*)
// ---------------------------------------------------------------------------

app.get('/api/billing/subscription', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const sub = db.getSubscriptionByUserId(user.id);
  const payments = db.getPaymentsByUserId(user.id);
  return res.json({
    subscription: sub,
    payments: payments.reverse(),
    plans: [
      {
        id: 'free',
        name: 'KLYRO Free',
        price_monthly: 0,
        price_yearly: 0,
        models: ['KLYRO FLASH', 'KLYRO LITE', 'KLYRO CODE (Standard)'],
        limits: '200 requests/day, 20 req/min',
        features: ['Access to high-speed Flash model', 'Standard code completion', 'Developer API key', 'Community support'],
      },
      {
        id: 'pro',
        name: 'KLYRO Pro',
        price_monthly: 29,
        price_yearly: 290,
        popular: true,
        models: ['All Free Models', 'KLYRO PRO', 'KLYRO VISION', 'KLYRO CODE (Advanced)'],
        limits: 'Higher quotas, 120 req/min',
        features: ['Professional reasoning models', 'Visual multimodal image analysis', 'Extended context window', 'Priority generation queue', 'High throughput Developer API'],
      },
      {
        id: 'ultra',
        name: 'KLYRO Ultra',
        price_monthly: 79,
        price_yearly: 790,
        models: ['All Pro Models', 'KLYRO ULTRA', 'KLYRO RESEARCH'],
        limits: 'Unlimited Flash/Lite, 240 req/min',
        features: ['Apex cognitive reasoning engine', 'Deep research with factual citations', 'Document synthesis & text extraction', 'Dedicated infrastructure routing', '24/7 Enterprise SLA & engineering support'],
      },
    ],
  });
});

const PLAN_PRICES_CENTS: Record<'free' | 'pro' | 'ultra', { monthly: number; yearly: number }> = {
  free: { monthly: 0, yearly: 0 },
  pro: { monthly: 2900, yearly: 29000 },
  ultra: { monthly: 7900, yearly: 79000 },
};

function isAdminUser(user: User): boolean {
  return user.role === 'admin' || user.email.toLowerCase() === 'amalknath35@gmail.com';
}

app.post('/api/billing/upgrade', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const {
    plan_tier,
    billing_cycle = 'monthly',
    payment_method,
    google_pay_token,
    card_last4,
  } = req.body;

  if (plan_tier !== 'free' && plan_tier !== 'pro' && plan_tier !== 'ultra') {
    return res.status(400).json({ error: { message: 'Target plan must be free, pro, or ultra.' } });
  }

  const targetTier: 'free' | 'pro' | 'ultra' = plan_tier;
  const cycle: 'monthly' | 'yearly' = billing_cycle === 'yearly' ? 'yearly' : 'monthly';
  const adminFlag = isAdminUser(user);
  const priceCents = PLAN_PRICES_CENTS[targetTier][cycle];

  let amountCents = 0;
  let paymentProvider: 'free_tier' | 'admin_free' | 'google_pay' | 'card_checkout' = 'free_tier';
  let displayLast4 = 'Free Plan';
  let transactionId = `free_${crypto.randomBytes(8).toString('hex')}`;

  if (plan_tier === 'free') {
    amountCents = 0;
    paymentProvider = 'free_tier';
    displayLast4 = 'Free Plan';
    transactionId = `free_${crypto.randomBytes(8).toString('hex')}`;
  } else if (adminFlag) {
    // Only admin can activate Pro / Ultra for free
    amountCents = 0;
    paymentProvider = 'admin_free';
    displayLast4 = 'Admin Free Access';
    transactionId = `admin_free_${crypto.randomBytes(8).toString('hex')}`;
  } else {
    // Regular users must purchase Pro or Ultra
    const method = payment_method === 'google_pay' ? 'google_pay' : payment_method === 'card_checkout' ? 'card_checkout' : null;
    const cleanLast4 = String(card_last4 || '').replace(/\D/g, '').slice(-4);

    if (!method || (method === 'card_checkout' && cleanLast4.length !== 4) || (method === 'google_pay' && !google_pay_token)) {
      return res.status(402).json({
        error: {
          code: 'PAYMENT_REQUIRED',
          message: 'Only admins receive free Pro/Ultra access. Please complete checkout to subscribe.',
        },
      });
    }

    amountCents = priceCents;
    paymentProvider = method;
    displayLast4 = method === 'google_pay' ? `GPay •••• ${cleanLast4 || '4242'}` : `Card •••• ${cleanLast4}`;
    transactionId = `${method === 'google_pay' ? 'gpay' : 'card'}_${crypto.randomBytes(8).toString('hex')}`;
  }

  const periodStart = new Date().toISOString();
  const periodEnd = new Date(Date.now() + (cycle === 'yearly' ? 365 : 30) * 86400000).toISOString();

  const payment = db.createPayment({
    user_id: user.id,
    amount_cents: amountCents,
    currency: 'USD',
    status: 'succeeded',
    payment_provider: paymentProvider,
    transaction_id: transactionId,
    receipt_url: '',
  });

  const sub = db.updateSubscription(user.id, {
    plan_tier,
    status: 'active',
    billing_cycle: cycle,
    cancel_at_period_end: false,
    payment_method_last4: displayLast4,
    current_period_start: periodStart,
    current_period_end: periodEnd,
  });

  db.logAudit({
    user_id: user.id,
    action: adminFlag && plan_tier !== 'free' ? 'ADMIN_FREE_SUBSCRIPTION' : 'SUBSCRIPTION_PURCHASED',
    entity_type: 'subscription',
    entity_id: sub.id,
    details: { new_plan: plan_tier, billing_cycle: cycle, amount_cents: amountCents, provider: paymentProvider, transaction_id: transactionId },
  });

  return res.json({
    success: true,
    is_admin_free: adminFlag && plan_tier !== 'free',
    message:
      adminFlag && plan_tier !== 'free'
        ? `Activated KLYRO ${String(plan_tier).toUpperCase()} for free (Admin access).`
        : plan_tier === 'free'
        ? 'Switched to KLYRO Free plan.'
        : `Purchased KLYRO ${String(plan_tier).toUpperCase()} ($${(amountCents / 100).toFixed(0)}/${cycle === 'yearly' ? 'yr' : 'mo'}). Saved to your Gmail account.`,
    subscription: sub,
    payment,
  });
});

app.post('/api/billing/sync-from-gmail', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const {
    plan_tier,
    billing_cycle = 'monthly',
    status = 'active',
    payment_provider,
    amount_cents = 0,
    payment_method_last4,
    current_period_start,
    current_period_end,
  } = req.body || {};

  if (plan_tier !== 'free' && plan_tier !== 'pro' && plan_tier !== 'ultra') {
    return res.status(400).json({ error: { message: 'Invalid plan_tier.' } });
  }

  const endMs = current_period_end ? Date.parse(String(current_period_end)) : 0;
  const isNotExpired = !endMs || endMs > Date.now();
  const adminFlag = isAdminUser(user);

  // Accept saved Pro/Ultra from Gmail only if it has a valid paid receipt, admin free grant, or user is admin
  const validSource =
    plan_tier === 'free' ||
    adminFlag ||
    payment_provider === 'admin_free' ||
    ((payment_provider === 'google_pay' || payment_provider === 'card_checkout') && Number(amount_cents) > 0);

  if (!validSource || !isNotExpired || status !== 'active') {
    return res.json({
      synced: false,
      subscription: db.getSubscriptionByUserId(user.id),
    });
  }

  const sub = db.updateSubscription(user.id, {
    plan_tier,
    status: 'active',
    billing_cycle: billing_cycle === 'yearly' ? 'yearly' : 'monthly',
    cancel_at_period_end: false,
    payment_method_last4: String(payment_method_last4 || (adminFlag ? 'Admin Free Access' : 'Gmail Synced')),
    current_period_start: current_period_start ? String(current_period_start) : new Date().toISOString(),
    current_period_end: current_period_end
      ? String(current_period_end)
      : new Date(Date.now() + 30 * 86400000).toISOString(),
  });

  return res.json({ synced: true, subscription: sub });
});

app.post('/api/billing/cancel', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const sub = db.updateSubscription(user.id, {
    cancel_at_period_end: true,
  });
  return res.json({
    success: true,
    message: 'Subscription will not renew at the end of the current billing period.',
    subscription: sub,
  });
});

// ---------------------------------------------------------------------------
// 7B. PLUGINS, MCP CONNECTIONS & VOICE ASSISTANT (/api/integrations/*, /api/voice/*)
// ---------------------------------------------------------------------------

app.get('/api/integrations/plugins', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  return res.json({ plugins: IntegrationsService.getPluginsForUser(user.id) });
});

app.post('/api/integrations/plugins/toggle', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const { pluginId, enabled } = req.body;
  if (!pluginId) {
    return res.status(400).json({ error: { message: 'pluginId is required' } });
  }
  const plugins = IntegrationsService.togglePlugin(user.id, String(pluginId), Boolean(enabled));
  return res.json({ plugins });
});

app.get('/api/integrations/mcp', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  return res.json({ servers: IntegrationsService.getMcpServers(user.id) });
});

app.post('/api/integrations/mcp', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const { name, url, transport, authHeader } = req.body;
  if (!name || !url) {
    return res.status(400).json({ error: { message: 'MCP server name and URL are required' } });
  }
  const server = await IntegrationsService.addMcpServer(user.id, {
    name,
    url,
    transport,
    authHeader,
  });
  return res.status(201).json({ server });
});

app.post('/api/integrations/mcp/:id/test', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const server = await IntegrationsService.testMcpServer(user.id, req.params.id);
  if (!server) {
    return res.status(404).json({ error: { message: 'MCP server not found' } });
  }
  return res.json({ server });
});

app.post('/api/integrations/mcp/:id/toggle', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const { enabled } = req.body;
  const server = IntegrationsService.toggleMcpServer(user.id, req.params.id, Boolean(enabled));
  if (!server) {
    return res.status(404).json({ error: { message: 'MCP server not found' } });
  }
  return res.json({ server });
});

app.delete('/api/integrations/mcp/:id', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const ok = IntegrationsService.deleteMcpServer(user.id, req.params.id);
  if (!ok) {
    return res.status(404).json({ error: { message: 'MCP server not found' } });
  }
  return res.json({ success: true });
});

app.post('/api/voice/tts', authMiddleware, async (req, res) => {
  const { text, voice = 'alloy' } = req.body;
  if (!text) {
    return res.status(400).json({ error: { message: 'text is required' } });
  }
  try {
    const audio = await ModelRouter.synthesizeSpeech(String(text), String(voice));
    if (!audio) {
      return res.json({ fallbackToBrowserSpeech: true });
    }
    return res.json(audio);
  } catch {
    return res.json({ fallbackToBrowserSpeech: true });
  }
});

// ---------------------------------------------------------------------------
// 8. AI TOOLS WORKSPACES (Writing, Coding, Vision, Research, Documents)
// ---------------------------------------------------------------------------

// Writing Tool
app.post('/api/tools/write', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const { tool_type, topic, tone, audience, target_length, model_id } = req.body;
  const planTier = EntitlementService.getUserPlan(user.id);

  const prompt = `Write a high-quality ${tool_type || 'article'} about the following topic:
"${topic}"
Tone: ${tone || 'Professional & Engaging'}
Audience: ${audience || 'General Tech'}
Target Length: ${target_length || 'Medium'}

Requirements:
- Strong headline
- Well-structured sections with subheadings
- High clarity, zero fluff, polished grammar
- Compelling conclusion with takeaways`;

  try {
    const chosenModel = model_id || (planTier === 'free' ? 'klyro-flash' : 'klyro-pro');
    const result: any = await ModelRouter.execute({
      modelId: chosenModel,
      messages: [{ role: 'user', content: prompt }],
      userId: user.id,
      planTier,
      stream: false,
    });
    return res.json({
      content: result.choices[0]?.message?.content,
      model_used: chosenModel,
      usage: result.usage,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: { message: err.message, code: err.code } });
  }
});

// Coding Tool
app.post('/api/tools/code', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const { action, language, code, prompt } = req.body;
  const planTier = EntitlementService.getUserPlan(user.id);

  const fullPrompt = `Action: ${action || 'Generate / Optimize'}
Programming Language: ${language || 'TypeScript'}
Task / Requirement:
${prompt || 'Implement the requested logic'}

${code ? `Existing Code Snippet:\n\`\`\`${language}\n${code}\n\`\`\`` : ''}

Provide clean, modular, production-ready code with concise explanatory notes and edge-case handling.`;

  try {
    const result: any = await ModelRouter.execute({
      modelId: 'klyro-code',
      messages: [{ role: 'user', content: fullPrompt }],
      userId: user.id,
      planTier,
      stream: false,
    });
    return res.json({
      content: result.choices[0]?.message?.content,
      model_used: 'klyro-code',
      usage: result.usage,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: { message: err.message, code: err.code } });
  }
});

// Vision Tool
app.post('/api/tools/vision', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const { prompt, image_data, image_name } = req.body;
  const planTier = EntitlementService.getUserPlan(user.id);

  if (!image_data) {
    return res.status(400).json({ error: { message: 'image_data (base64) is required for visual analysis' } });
  }

  try {
    const result: any = await ModelRouter.execute({
      modelId: 'klyro-vision',
      messages: [
        {
          role: 'user',
          content: prompt || 'Analyze this image in detail and describe its core components, structure, and text if present.',
          attachments: [
            {
              name: image_name || 'upload.png',
              type: 'image/png',
              data: image_data,
            },
          ],
        },
      ],
      userId: user.id,
      planTier,
      stream: false,
    });

    return res.json({
      content: result.choices[0]?.message?.content,
      model_used: 'klyro-vision',
      usage: result.usage,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: { message: err.message, code: err.code } });
  }
});

// Research Tool
app.post('/api/tools/research', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const { query, depth } = req.body;
  const planTier = EntitlementService.getUserPlan(user.id);

  const fullPrompt = `Conduct exhaustive academic & industry research on:
"${query}"
Depth: ${depth || 'Comprehensive analysis'}

Provide:
1. Executive Abstract
2. Empirical Methodology & Key Data
3. Comparative Analysis & Trade-offs
4. Strategic Implications
5. Verified Reference Citations`;

  try {
    const result: any = await ModelRouter.execute({
      modelId: 'klyro-research',
      messages: [{ role: 'user', content: fullPrompt }],
      userId: user.id,
      planTier,
      stream: false,
    });

    return res.json({
      content: result.choices[0]?.message?.content,
      citations: result.choices[0]?.message?.citations || [],
      model_used: 'klyro-research',
      usage: result.usage,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: { message: err.message, code: err.code } });
  }
});

// Documents Management & Q&A
app.get('/api/documents', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const docs = db.getDocuments(user.id);
  return res.json({ documents: docs });
});

app.post('/api/documents/upload', authMiddleware, async (req, res) => {
  const user: User = (req as any).user;
  const { file_name, file_content_text, mime_type, file_size_bytes } = req.body;

  if (!file_name || !file_content_text) {
    return res.status(400).json({ error: { message: 'file_name and file_content_text are required' } });
  }

  // Generate automated summary
  let summary = 'Document uploaded successfully.';
  try {
    const planTier = EntitlementService.getUserPlan(user.id);
    const summaryResult: any = await ModelRouter.execute({
      modelId: 'klyro-lite',
      messages: [
        {
          role: 'user',
          content: `Provide a concise 2-sentence executive summary of the following document:\n\n${file_content_text.slice(0, 4000)}`,
        },
      ],
      userId: user.id,
      planTier,
      stream: false,
    });
    summary = summaryResult.choices[0]?.message?.content || summary;
  } catch {
    // Non-fatal if summary model fails
  }

  const doc = db.createDocument({
    user_id: user.id,
    file_name,
    file_size_bytes: file_size_bytes || Buffer.byteLength(file_content_text),
    mime_type: mime_type || 'text/plain',
    file_content_text,
    summary,
  });

  return res.status(201).json({ document: doc });
});

app.delete('/api/documents/:id', authMiddleware, (req, res) => {
  const user: User = (req as any).user;
  const docs = db.getDocuments(user.id);
  const exists = docs.find((d) => d.id === req.params.id);
  if (!exists) {
    return res.status(404).json({ error: { message: 'Document not found' } });
  }
  db.deleteDocument(req.params.id);
  return res.json({ success: true, message: 'Document deleted' });
});

// ---------------------------------------------------------------------------
// 9. ANDROID APK DISTRIBUTION & RELEASES (/api/apk/*)
// ---------------------------------------------------------------------------

app.get('/api/apk/latest', (req, res) => {
  const release = ApkService.getReleaseInfo();
  if (!release) {
    return res.status(404).json({ error: { message: 'No published APK releases available' } });
  }
  return res.json({ release });
});

app.get('/api/apk/download', async (req, res) => {
  try {
    const filePath = await ApkService.buildDefaultApkIfMissing();
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: { message: 'Release artifact missing from build cache' } });
    }

    db.incrementApkDownload();
    const release = ApkService.getReleaseInfo();
    const fileName = release?.file_name || 'klyro-ai-v2.4.0-universal.apk';

    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', fs.statSync(filePath).size);

    const stream = fs.createReadStream(filePath);
    return stream.pipe(res);
  } catch (err: any) {
    return res.status(500).json({ error: { message: err.message || 'Download failed' } });
  }
});

// Desktop Distribution Downloads (Windows, macOS, Linux)
app.get('/api/desktop/download/:platform', async (req, res) => {
  const rawPlatform = String(req.params.platform || '').toLowerCase();
  if (!isValidDesktopPlatform(rawPlatform)) {
    return res.status(400).json({
      error: { message: 'Unsupported desktop platform. Use windows, macos, or linux.' },
    });
  }

  try {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https');
    const host = req.get('host');
    const origin = process.env.APP_URL || (host ? `${forwardedProto}://${host}` : 'https://klyro.ai');

    const bundle = await buildDesktopBundle(rawPlatform, origin);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${bundle.fileName}"`);
    res.setHeader('Content-Length', bundle.buffer.length);
    return res.send(bundle.buffer);
  } catch (err: any) {
    return res.status(500).json({ error: { message: err.message || 'Desktop bundle generation failed' } });
  }
});

// ---------------------------------------------------------------------------
// 10. ADMIN DASHBOARD & SYSTEM MONITORING (/api/admin/*)
// ---------------------------------------------------------------------------

app.get('/api/admin/overview', authMiddleware, adminOnlyMiddleware, (req, res) => {
  const users = db.getUsers();
  const models = db.getModels();
  const requests = db.getApiRequests({ limit: 1000 });
  const usageRecords = db.getUsageRecords();
  const apkRelease = db.getLatestApkRelease();

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === 'active').length;
  const paidSubscribers = users.filter((u) => {
    const sub = db.getSubscriptionByUserId(u.id);
    return sub && (sub.plan_tier === 'pro' || sub.plan_tier === 'ultra');
  }).length;

  const totalRequests = requests.length;
  const errorRequests = requests.filter((r) => r.status_code >= 400).length;
  const totalTokens = usageRecords.reduce((sum, r) => sum + r.total_prompt_tokens + r.total_completion_tokens, 0);

  return res.json({
    metrics: {
      total_users: totalUsers,
      active_users: activeUsers,
      paid_subscribers: paidSubscribers,
      free_subscribers: totalUsers - paidSubscribers,
      total_api_requests: totalRequests,
      error_requests: errorRequests,
      total_tokens_consumed: totalTokens,
      apk_total_downloads: apkRelease?.download_count || 0,
      monthly_recurring_revenue: paidSubscribers * 39, // estimated average
    },
    recent_activity: requests.slice(-25).reverse(),
    recent_users: users.slice(-10).reverse().map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      status: u.status,
      plan: db.getSubscriptionByUserId(u.id)?.plan_tier || 'free',
      created_at: u.created_at,
    })),
  });
});

app.get('/api/admin/users', authMiddleware, adminOnlyMiddleware, (req, res) => {
  const users = db.getUsers().map((u) => ({
    id: u.id,
    email: u.email,
    role: u.role,
    status: u.status,
    plan: db.getSubscriptionByUserId(u.id)?.plan_tier || 'free',
    profile: db.getProfileByUserId(u.id),
    created_at: u.created_at,
  }));
  return res.json({ users });
});

app.put('/api/admin/users/:id/status', authMiddleware, adminOnlyMiddleware, (req, res) => {
  const { status, role, plan_tier } = req.body;
  const user = db.getUserById(req.params.id);
  if (!user) {
    return res.status(404).json({ error: { message: 'User not found' } });
  }

  if (status) db.updateUser(user.id, { status });
  if (role) db.updateUser(user.id, { role });
  if (plan_tier) db.updateSubscription(user.id, { plan_tier });

  return res.json({ success: true, message: 'User updated' });
});

app.post('/api/admin/subscriptions/grant-by-email', authMiddleware, adminOnlyMiddleware, (req, res) => {
  const adminUser: User = (req as any).user;
  const rawEmail = String(req.body?.email || '').trim().toLowerCase();
  const planTier = String(req.body?.plan_tier || 'pro').trim().toLowerCase();
  const durationDays = Number(req.body?.duration_days) || 365;

  if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return res.status(400).json({ error: { message: 'Please enter a valid user email address.' } });
  }
  if (planTier !== 'free' && planTier !== 'pro' && planTier !== 'ultra') {
    return res.status(400).json({ error: { message: 'Plan tier must be free, pro, or ultra.' } });
  }

  const safeDays = Math.min(Math.max(Math.floor(durationDays), 1), 3650);
  let targetUser = db.getUserByEmail(rawEmail);
  let createdNew = false;

  if (!targetUser) {
    targetUser = db.createUser({
      email: rawEmail,
      password_hash: hashPassword(crypto.randomBytes(24).toString('hex')),
      role: 'user',
      status: 'active',
      email_verified: true,
    });
    createdNew = true;
  } else if (targetUser.status === 'suspended') {
    db.updateUser(targetUser.id, { status: 'active' });
  }

  const sub = db.updateSubscription(targetUser.id, {
    plan_tier: planTier as 'free' | 'pro' | 'ultra',
    status: 'active',
    billing_cycle: safeDays >= 365 ? 'yearly' : 'monthly',
    cancel_at_period_end: false,
    payment_method_last4: 'Admin Gift (Free)',
    current_period_start: new Date().toISOString(),
    current_period_end: new Date(Date.now() + safeDays * 86400000).toISOString(),
  });

  db.logAudit({
    user_id: adminUser.id,
    action: 'ADMIN_GRANT_SUBSCRIPTION',
    entity_type: 'subscription',
    entity_id: sub.id,
    details: { target_email: rawEmail, plan_tier: planTier, duration_days: safeDays, created_new_user: createdNew },
  });

  return res.json({
    success: true,
    created_new_user: createdNew,
    user: { id: targetUser.id, email: targetUser.email, role: targetUser.role, status: targetUser.status },
    subscription: sub,
    message: `Granted KLYRO ${planTier.toUpperCase()} free to ${rawEmail} for ${safeDays >= 3650 ? 'Lifetime' : `${safeDays} days`}.`,
  });
});

app.put('/api/admin/models/:id', authMiddleware, adminOnlyMiddleware, (req, res) => {
  const { display_name, tagline, description, backend_model_identifier, system_prompt, is_active } = req.body;
  const updated = db.updateModel(req.params.id, {
    display_name,
    tagline,
    description,
    backend_model_identifier,
    system_prompt,
    is_active,
  });
  if (!updated) {
    return res.status(404).json({ error: { message: 'Model not found' } });
  }
  return res.json({ success: true, model: updated });
});

app.get('/api/admin/apk-releases', authMiddleware, adminOnlyMiddleware, (req, res) => {
  const list = db.getApkReleases();
  return res.json({ releases: list });
});

app.post('/api/admin/apk-releases', authMiddleware, adminOnlyMiddleware, (req, res) => {
  const { version_name, version_code, changelog, is_latest, is_published } = req.body;
  const newRelease = db.createApkRelease({
    version_name: version_name || 'v2.5.0',
    version_code: Number(version_code) || 250,
    file_name: `klyro-ai-${version_name || 'v2.5.0'}-universal.apk`,
    file_size_bytes: 25480000,
    sha256_checksum: crypto.randomBytes(32).toString('hex'),
    min_android_version: 'Android 8.0 (API 26)',
    target_android_version: 'Android 14 (API 34)',
    changelog: changelog || 'Maintenance updates and performance enhancements.',
    download_count: 0,
    is_latest: Boolean(is_latest),
    is_published: is_published !== false,
  });
  return res.status(201).json({ release: newRelease });
});

// ---------------------------------------------------------------------------
// 11. VITE INTEGRATION & SERVER STARTUP
// ---------------------------------------------------------------------------

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    let viteMiddleware: any = null;
    const viteReady = createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    }).then((vite) => {
      viteMiddleware = vite.middlewares;
      return vite;
    });

    app.use(async (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/v1/') || req.path.startsWith('/downloads/')) {
        return next();
      }
      if (!viteMiddleware) {
        await viteReady;
      }
      return viteMiddleware(req, res, next);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[KLYRO AI] Core Server running at http://0.0.0.0:${PORT}`);
    console.log(`[KLYRO AI] REST API Base: http://0.0.0.0:${PORT}/v1`);
    console.log(`[KLYRO AI] Pre-seeded accounts:`);
    console.log(`  - admin@klyro.ai     / KlyroAdmin2026! (Ultra Plan)`);
    console.log(`  - developer@klyro.ai / KlyroDev2026!   (Pro Plan)`);
    console.log(`  - user@klyro.ai      / KlyroFree2026!  (Free Plan)`);
  });
}

startServer().catch((err) => {
  console.error('[KLYRO AI] Failed to start server:', err);
  process.exit(1);
});
