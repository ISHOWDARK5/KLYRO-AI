/**
 * KLYRO AI — Client API SDK
 * Connects frontend views to the full-stack KLYRO backend services.
 */

import { auth } from './firebase.ts';

export interface UserSession {
  user: {
    id: string;
    email: string;
    role: 'user' | 'developer' | 'admin' | 'superadmin';
    status: string;
  };
  profile: {
    id: string;
    full_name: string;
    company?: string;
    theme: string;
    preferred_model_id: string;
    bio?: string;
  };
  subscription: {
    id: string;
    plan_tier: 'free' | 'pro' | 'ultra';
    status: string;
    billing_cycle: 'monthly' | 'yearly';
    current_period_end: string;
    cancel_at_period_end?: boolean;
    payment_method_last4?: string;
  };
}

export interface ModelItem {
  id: string;
  display_name: string;
  tagline: string;
  description: string;
  category: string;
  access_tier: 'free' | 'pro' | 'ultra' | 'free_and_premium';
  backend_model_identifier: string;
  system_prompt?: string;
  context_window: number;
  max_output_tokens: number;
  supports_streaming: boolean;
  supports_vision: boolean;
  supports_tools: boolean;
  supports_research: boolean;
  input_cost_per_million?: number;
  output_cost_per_million?: number;
  user_has_access: boolean;
  user_daily_limit: number;
  user_minute_limit: number;
}

export interface StreamPacket {
  type: 'search_status' | 'thinking' | 'tool_call' | 'text' | 'citations';
  text?: string;
  query?: string;
  phase?: 'searching' | 'done';
  toolName?: string;
  toolResult?: unknown;
  citations?: Array<{ title: string; url: string; snippet?: string }>;
}

export interface PluginItem {
  id: string;
  name: string;
  description: string;
  category: 'search' | 'compute' | 'web' | 'developer';
  enabled: boolean;
}

export interface McpServerItem {
  id: string;
  name: string;
  url: string;
  transport: 'http' | 'sse';
  enabled: boolean;
  status: 'connected' | 'error' | 'untested';
  lastError?: string;
  tools: Array<{ name: string; description: string }>;
  createdAt: string;
}

export class ApiClient {
  private static getToken(): string | null {
    try {
      return localStorage.getItem('klyro_token');
    } catch {
      return null;
    }
  }

  public static setToken(token: string): void {
    try {
      localStorage.setItem('klyro_token', token);
    } catch {
      // ignore storage access errors
    }
  }

  public static clearToken(): void {
    try {
      localStorage.removeItem('klyro_token');
    } catch {
      // ignore storage access errors
    }
  }

  private static async request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const method = (options.method || 'GET').toUpperCase();
    const maxAttempts = method === 'GET' ? 3 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetch(endpoint, {
          ...options,
          headers,
        });

        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 500 * attempt));
          continue;
        }

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          const err: any = new Error(data.error?.message || `Request failed with status ${res.status}`);
          err.status = res.status;
          err.code = data.error?.code;
          err.details = data.error?.details;
          throw err;
        }

        return data;
      } catch (err: any) {
        if (attempt < maxAttempts && !err?.status) {
          await new Promise((r) => setTimeout(r, 500 * attempt));
          continue;
        }
        throw err;
      }
    }

    throw new Error('Request failed after retries');
  }

  // --- Auth ---
  public static async register(email: string, password: string, full_name?: string): Promise<UserSession & { token: string }> {
    const data = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name }),
    });
    if (data.token) this.setToken(data.token);
    return data;
  }

  public static async login(email: string, password: string): Promise<UserSession & { token: string }> {
    const data = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) this.setToken(data.token);
    return data;
  }

  public static async loginWithFirebaseGoogle(idToken: string): Promise<UserSession & { token: string }> {
    const data = await this.request('/api/auth/firebase-google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
    if (data.token) this.setToken(data.token);
    return data;
  }

  public static async getMe(): Promise<UserSession> {
    return this.request('/api/auth/me');
  }

  public static async logout(): Promise<void> {
    try {
      await this.request('/api/auth/logout', { method: 'POST' });
    } finally {
      this.clearToken();
    }
  }

  public static async updateProfile(profile: Partial<UserSession['profile']>): Promise<any> {
    return this.request('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  }

  // --- Models ---
  public static async getModels(): Promise<{ models: ModelItem[]; current_plan: string }> {
    return this.request('/api/models');
  }

  // --- Chat & Streaming ---
  public static async streamChat(
    modelId: string,
    messages: Array<{ role: string; content: string; attachments?: any[] }>,
    onDelta: (text: string) => void,
    onDone: () => void,
    onError: (err: any) => void,
    chatOptions?: {
      webSearch?: boolean;
      deepThinking?: boolean;
      effort?: 'low' | 'medium' | 'high' | 'extra' | 'max';
      permissionMode?: 'manual' | 'auto';
      usePlugins?: boolean;
      enabledPlugins?: string[];
      onPacket?: (packet: StreamPacket) => void;
    }
  ): Promise<void> {
    const executeFetch = async (authToken: string | null) =>
      fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          modelId,
          messages,
          stream: true,
          webSearch: Boolean(chatOptions?.webSearch),
          deepThinking: Boolean(chatOptions?.deepThinking),
          effort: chatOptions?.effort || 'medium',
          permissionMode: chatOptions?.permissionMode || 'auto',
          usePlugins: Boolean(chatOptions?.usePlugins),
          enabledPlugins: chatOptions?.enabledPlugins,
        }),
      });

    let token = this.getToken();
    try {
      let response = await executeFetch(token);

      if (response.status === 401 && auth.currentUser?.emailVerified) {
        try {
          const freshIdToken = await auth.currentUser.getIdToken(true);
          const refreshed = await this.loginWithFirebaseGoogle(freshIdToken);
          token = refreshed.token || this.getToken();
          response = await executeFetch(token);
        } catch {
          // fall through to standard error handling
        }
      }

      if (!response.ok) {
        const errorJson = await response.json().catch(() => ({}));
        const err: any = new Error(errorJson.error?.message || 'Chat generation failed');
        err.status = response.status;
        err.code = errorJson.error?.code;
        err.details = errorJson.error?.details;
        onError(err);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('ReadableStream not supported in this environment');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.replace(/^data:\s*/, '');
          if (payload === '[DONE]') {
            onDone();
            return;
          }
          try {
            const parsed: StreamPacket = JSON.parse(payload);
            if (chatOptions?.onPacket) {
              chatOptions.onPacket(parsed);
            }
            if ((parsed.type === 'text' || !parsed.type) && parsed.text) {
              onDelta(parsed.text);
            }
          } catch {
            // ignore non-json chunk
          }
        }
      }
      onDone();
    } catch (err) {
      onError(err);
    }
  }

  // Non-streaming chat fallback
  public static async sendChat(modelId: string, messages: any[]): Promise<any> {
    return this.request('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ modelId, messages, stream: false }),
    });
  }

  // --- Conversations ---
  public static async getConversations(): Promise<{ conversations: any[] }> {
    return this.request('/api/conversations');
  }

  public static async createConversation(model_id: string, title?: string): Promise<{ conversation: any }> {
    return this.request('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ model_id, title }),
    });
  }

  public static async getConversation(id: string): Promise<{ conversation: any; messages: any[] }> {
    return this.request(`/api/conversations/${id}`);
  }

  public static async deleteConversation(id: string): Promise<any> {
    return this.request(`/api/conversations/${id}`, { method: 'DELETE' });
  }

  public static async addMessage(convId: string, message: { role: string; content: string; model_used?: string; citations?: any[]; attachments?: any[] }): Promise<any> {
    return this.request(`/api/conversations/${convId}/messages`, {
      method: 'POST',
      body: JSON.stringify(message),
    });
  }

  // --- API Keys ---
  public static async getApiKeys(): Promise<{ keys: any[] }> {
    return this.request('/api/keys');
  }

  public static async createApiKey(data: { key_name: string; description?: string; allowed_models?: string[]; expires_in_days?: number }): Promise<any> {
    return this.request('/api/keys', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public static async rotateApiKey(keyId: string): Promise<any> {
    return this.request(`/api/keys/${keyId}/rotate`, { method: 'POST' });
  }

  public static async revokeApiKey(keyId: string): Promise<any> {
    return this.request(`/api/keys/${keyId}/revoke`, { method: 'POST' });
  }

  public static async deleteApiKey(keyId: string): Promise<any> {
    return this.request(`/api/keys/${keyId}`, { method: 'DELETE' });
  }

  // --- Billing & Subscriptions ---
  public static async getBillingInfo(): Promise<any> {
    return this.request('/api/billing/subscription');
  }

  public static async upgradePlan(
    plan_tier: 'free' | 'pro' | 'ultra',
    billing_cycle: 'monthly' | 'yearly' = 'monthly',
    details?: {
      payment_method?: 'google_pay' | 'card_checkout' | 'admin_free';
      google_pay_token?: string;
      card_last4?: string;
    }
  ): Promise<any> {
    return this.request('/api/billing/upgrade', {
      method: 'POST',
      body: JSON.stringify({
        plan_tier,
        billing_cycle,
        payment_method: details?.payment_method,
        google_pay_token: details?.google_pay_token,
        card_last4: details?.card_last4,
      }),
    });
  }

  public static async syncSubscriptionFromGmail(payload: {
    plan_tier: 'free' | 'pro' | 'ultra';
    billing_cycle: 'monthly' | 'yearly';
    status: string;
    payment_provider: string;
    amount_cents: number;
    payment_method_last4?: string;
    current_period_start?: string;
    current_period_end?: string;
  }): Promise<{ synced: boolean; subscription: any }> {
    return this.request('/api/billing/sync-from-gmail', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public static async cancelPlan(): Promise<any> {
    return this.request('/api/billing/cancel', { method: 'POST' });
  }

  // --- Plugins & MCP Connections ---
  public static async getPlugins(): Promise<{ plugins: PluginItem[] }> {
    return this.request('/api/integrations/plugins');
  }

  public static async togglePlugin(pluginId: string, enabled: boolean): Promise<{ plugins: PluginItem[] }> {
    return this.request('/api/integrations/plugins/toggle', {
      method: 'POST',
      body: JSON.stringify({ pluginId, enabled }),
    });
  }

  public static async getMcpServers(): Promise<{ servers: McpServerItem[] }> {
    return this.request('/api/integrations/mcp');
  }

  public static async addMcpServer(data: {
    name: string;
    url: string;
    transport?: 'http' | 'sse';
    authHeader?: string;
  }): Promise<{ server: McpServerItem }> {
    return this.request('/api/integrations/mcp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public static async testMcpServer(id: string): Promise<{ server: McpServerItem }> {
    return this.request(`/api/integrations/mcp/${id}/test`, { method: 'POST' });
  }

  public static async toggleMcpServer(id: string, enabled: boolean): Promise<{ server: McpServerItem }> {
    return this.request(`/api/integrations/mcp/${id}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  }

  public static async deleteMcpServer(id: string): Promise<any> {
    return this.request(`/api/integrations/mcp/${id}`, { method: 'DELETE' });
  }

  // --- Voice Assistant TTS ---
  public static async synthesizeVoice(text: string, voice = 'alloy'): Promise<{
    audioBase64?: string;
    mimeType?: string;
    fallbackToBrowserSpeech?: boolean;
  }> {
    return this.request('/api/voice/tts', {
      method: 'POST',
      body: JSON.stringify({ text, voice }),
    });
  }

  // --- AI Tools ---
  public static async runWritingTool(params: { tool_type: string; topic: string; tone?: string; audience?: string; target_length?: string }): Promise<any> {
    return this.request('/api/tools/write', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  public static async runCodingTool(params: { action: string; language: string; prompt: string; code?: string }): Promise<any> {
    return this.request('/api/tools/code', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  public static async runVisionTool(params: { prompt: string; image_data: string; image_name?: string }): Promise<any> {
    return this.request('/api/tools/vision', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  public static async runResearchTool(params: { query: string; depth?: string }): Promise<any> {
    return this.request('/api/tools/research', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  // --- Documents ---
  public static async getDocuments(): Promise<{ documents: any[] }> {
    return this.request('/api/documents');
  }

  public static async uploadDocument(doc: { file_name: string; file_content_text: string; mime_type?: string }): Promise<any> {
    return this.request('/api/documents/upload', {
      method: 'POST',
      body: JSON.stringify(doc),
    });
  }

  public static async deleteDocument(id: string): Promise<any> {
    return this.request(`/api/documents/${id}`, { method: 'DELETE' });
  }

  // --- APK ---
  public static async getLatestApk(): Promise<{ release: any }> {
    return this.request('/api/apk/latest');
  }

  // --- Developer Portal & Analytics ---
  public static async getUsageAnalytics(): Promise<any> {
    return this.request('/v1/usage');
  }

  // --- Admin ---
  public static async getAdminOverview(): Promise<any> {
    return this.request('/api/admin/overview');
  }

  public static async getAdminUsers(): Promise<{ users: any[] }> {
    return this.request('/api/admin/users');
  }

  public static async updateAdminUser(id: string, data: { status?: string; role?: string; plan_tier?: string }): Promise<any> {
    return this.request(`/api/admin/users/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public static async grantAdminSubscriptionByEmail(
    email: string,
    plan_tier: 'free' | 'pro' | 'ultra',
    duration_days = 365
  ): Promise<any> {
    return this.request('/api/admin/subscriptions/grant-by-email', {
      method: 'POST',
      body: JSON.stringify({ email, plan_tier, duration_days }),
    });
  }

  public static async updateAdminModel(id: string, data: any): Promise<any> {
    return this.request(`/api/admin/models/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public static async getAdminApkReleases(): Promise<{ releases: any[] }> {
    return this.request('/api/admin/apk-releases');
  }

  public static async createAdminApkRelease(data: any): Promise<any> {
    return this.request('/api/admin/apk-releases', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}
