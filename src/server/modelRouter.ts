/**
 * KLYRO AI — Custom Model API Router, Live Web Search, Thinking & Tool Execution
 * Routes requests exclusively using the user's configured MODEL_API_KEY (OpenAI-compatible REST API).
 */

import { db } from './db.ts';
import { EntitlementService } from './entitlement.ts';
import { IntegrationsService } from './integrationsService.ts';
import { PlanTier } from './types.ts';

export interface ChatMessageInput {
  role: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: Array<{
    name: string;
    type: string;
    data?: string; // base64
    mime_type?: string;
  }>;
}

export interface ModelRouteOptions {
  modelId: string;
  messages: ChatMessageInput[];
  userId?: string;
  planTier: PlanTier;
  stream?: boolean;
  webSearch?: boolean;
  deepThinking?: boolean;
  effort?: 'low' | 'medium' | 'high' | 'extra' | 'max';
  permissionMode?: 'manual' | 'auto';
  usePlugins?: boolean;
  enabledPlugins?: string[];
  apiKeyId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface CitationItem {
  title: string;
  url: string;
  snippet?: string;
}

export interface StreamPacket {
  type: 'search_status' | 'thinking' | 'tool_call' | 'text' | 'citations';
  text?: string;
  query?: string;
  phase?: 'searching' | 'done';
  toolName?: string;
  toolResult?: unknown;
  citations?: CitationItem[];
}

export function resolveCustomModelEnv() {
  const apiKey = (
    process.env.MODEL_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.OPENROUTER_API_KEY ||
    process.env.GROQ_API_KEY ||
    process.env.DEEPSEEK_API_KEY ||
    process.env.TOGETHER_API_KEY ||
    process.env.CUSTOM_MODEL_API_KEY ||
    process.env.CUSTOM_API_KEY ||
    process.env.LLM_API_KEY ||
    process.env.API_KEY ||
    ''
  ).trim();

  let defaultBaseUrl = 'https://api.openai.com/v1';
  let defaultModel = '';

  if (apiKey.startsWith('sk-or-') || process.env.OPENROUTER_API_KEY) {
    defaultBaseUrl = 'https://openrouter.ai/api/v1';
    defaultModel = 'openrouter/free';
  } else if (apiKey.startsWith('gsk_') || process.env.GROQ_API_KEY) {
    defaultBaseUrl = 'https://api.groq.com/openai/v1';
    defaultModel = 'llama-3.3-70b-versatile';
  } else if (apiKey.startsWith('xai-')) {
    defaultBaseUrl = 'https://api.x.ai/v1';
    defaultModel = 'grok-2-latest';
  } else if (process.env.DEEPSEEK_API_KEY) {
    defaultBaseUrl = 'https://api.deepseek.com/v1';
    defaultModel = 'deepseek-chat';
  }

  const baseUrl = (process.env.MODEL_BASE_URL || defaultBaseUrl).replace(/\/+$/, '');
  return { apiKey, baseUrl, defaultModel };
}

function getModelGatewayConfig(modelId: string, backendHint?: string) {
  const { apiKey, baseUrl, defaultModel } = resolveCustomModelEnv();

  let resolvedModel = (process.env.MODEL_NAME || '').trim();
  if (!resolvedModel) {
    if (defaultModel) {
      resolvedModel = defaultModel;
    } else if (backendHint) {
      resolvedModel = backendHint;
    } else if (
      modelId === 'klyro-ultra' ||
      modelId === 'klyro-pro' ||
      modelId === 'klyro-2-ultra' ||
      modelId === 'klyro-2-pro'
    ) {
      resolvedModel = process.env.MODEL_NAME_PRO || 'gpt-4o';
    } else {
      resolvedModel = 'gpt-4o-mini';
    }
  }

  return { apiKey, baseUrl, resolvedModel };
}

const DEFAULT_OPENROUTER_FREE_FALLBACKS = [
  'openrouter/free',
  'nvidia/nemotron-3.5-lightning:free',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
  'z-ai/glm-5.3:free',
  'recursive/flint-v1.1:free',
  'prime-intellect/intellect-4:free',
];

let cachedFreeModels: { list: string[]; fetchedAt: number } = { list: [], fetchedAt: 0 };

async function getOpenRouterFreeModels(): Promise<string[]> {
  if (Date.now() - cachedFreeModels.fetchedAt < 15 * 60 * 1000 && cachedFreeModels.list.length > 0) {
    return cachedFreeModels.list;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch('https://openrouter.ai/api/v1/models', { signal: controller.signal });
    if (res.ok) {
      const data: any = await res.json();
      const dynamicFree = (Array.isArray(data?.data) ? data.data : [])
        .map((m: any) => String(m?.id || ''))
        .filter(
          (id: string) =>
            (id === 'openrouter/free' || id.endsWith(':free')) &&
            !id.startsWith('google/')
        );
      const merged = Array.from(new Set([...DEFAULT_OPENROUTER_FREE_FALLBACKS, ...dynamicFree]));
      cachedFreeModels = { list: merged, fetchedAt: Date.now() };
      return merged;
    }
  } catch {
    // Fallback to static list
  } finally {
    clearTimeout(timer);
  }
  return DEFAULT_OPENROUTER_FREE_FALLBACKS;
}

/**
 * Live Web Search aggregator (DuckDuckGo + Wikipedia) — works independently of model vendor.
 */
async function performLiveWebSearch(query: string): Promise<CitationItem[]> {
  const cleanQuery = query.trim().slice(0, 200);
  if (!cleanQuery) return [];

  const results: CitationItem[] = [];
  const seenUrls = new Set<string>();

  const addResult = (item: CitationItem) => {
    if (!item.url || seenUrls.has(item.url)) return;
    seenUrls.add(item.url);
    results.push(item);
  };

  await Promise.allSettled([
    // 1. DuckDuckGo Instant Answer API
    (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch(
          `https://api.duckduckgo.com/?q=${encodeURIComponent(cleanQuery)}&format=json&no_html=1&skip_disambig=1`,
          { headers: { 'User-Agent': 'KLYRO-AI-Search/2.4' }, signal: controller.signal }
        );
        if (res.ok) {
          const data: any = await res.json();
          if (data.AbstractURL && data.AbstractText) {
            addResult({
              title: data.Heading || cleanQuery,
              url: data.AbstractURL,
              snippet: String(data.AbstractText).slice(0, 240),
            });
          }
          for (const topic of data.RelatedTopics || []) {
            if (topic?.FirstURL && topic?.Text && results.length < 6) {
              addResult({
                title: String(topic.Text).split(' - ')[0].slice(0, 80),
                url: topic.FirstURL,
                snippet: String(topic.Text).slice(0, 220),
              });
            }
          }
        }
      } finally {
        clearTimeout(timer);
      }
    })(),

    // 2. Wikipedia Search API for reliable encyclopedic grounding
    (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
            cleanQuery
          )}&utf8=&format=json&srlimit=4`,
          { headers: { 'User-Agent': 'KLYRO-AI-Search/2.4' }, signal: controller.signal }
        );
        if (res.ok) {
          const data: any = await res.json();
          for (const item of data?.query?.search || []) {
            const title = String(item.title || '');
            const snippet = String(item.snippet || '').replace(/<[^>]+>/g, '');
            const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
            addResult({ title: `${title} — Wikipedia`, url, snippet });
          }
        }
      } finally {
        clearTimeout(timer);
      }
    })(),
  ]);

  return results.slice(0, 6);
}

function buildOpenAiMessages(
  messages: ChatMessageInput[],
  systemInstruction: string,
  supportsVision: boolean
) {
  const formatted: any[] = [{ role: 'system', content: systemInstruction }];

  for (const m of messages) {
    if (m.role === 'system') continue;
    const atts = m.attachments || [];
    if (m.role === 'user' && atts.length > 0 && supportsVision) {
      const parts: any[] = [{ type: 'text', text: m.content || 'Analyze the attached image.' }];
      for (const att of atts) {
        if (att.data && (att.type.startsWith('image/') || att.mime_type?.startsWith('image/'))) {
          const dataUri = att.data.startsWith('data:')
            ? att.data
            : `data:${att.mime_type || att.type || 'image/png'};base64,${att.data}`;
          parts.push({ type: 'image_url', image_url: { url: dataUri } });
        }
      }
      formatted.push({ role: 'user', content: parts });
    } else {
      formatted.push({ role: m.role, content: m.content });
    }
  }

  return formatted;
}

export class ModelRouter {
  public static async execute(options: ModelRouteOptions) {
    const startTime = Date.now();
    const { modelId, messages, userId, planTier, apiKeyId, ipAddress, userAgent } = options;

    // 1. Server-side Entitlement & Subscription Verification
    const entitlement = EntitlementService.checkAccess({
      userId: userId || null,
      planTier,
      modelId,
      apiKeyId,
    });

    if (!entitlement.allowed) {
      const errorStatus = entitlement.httpStatus || 403;
      const standardized = EntitlementService.formatErrorResponse(entitlement);

      db.logApiRequest({
        api_key_id: apiKeyId,
        user_id: userId,
        endpoint: '/chat/completions',
        method: 'POST',
        model_requested: modelId,
        status_code: errorStatus,
        tokens_prompt: 0,
        tokens_completion: 0,
        latency_ms: Date.now() - startTime,
        ip_address: ipAddress,
        user_agent: userAgent,
        error_code: entitlement.code,
      });

      const err: any = new Error(standardized.error.message);
      err.status = errorStatus;
      err.code = standardized.error.code;
      err.details = standardized.error.details;
      throw err;
    }

    const modelRecord = db.getModelById(modelId)!;
    const { apiKey, baseUrl, resolvedModel } = getModelGatewayConfig(
      modelId,
      modelRecord.backend_model_identifier
    );

    if (!apiKey) {
      const err: any = new Error(
        'Custom Model API key is not configured yet. Please add MODEL_API_KEY (and optional MODEL_BASE_URL / MODEL_NAME) in Settings > Secrets.'
      );
      err.status = 503;
      err.code = 'MODEL_API_KEY_REQUIRED';
      throw err;
    }

    // 2. Build System Prompt + Tools + Optional Deep Thinking
    const identityRule =
      'CRITICAL IDENTITY INSTRUCTION: Your name is KLYRO. You are created by KLYRO researchers. ' +
      'Never say you are Nemotron, NVIDIA, OpenAI, Anthropic, Meta, DeepSeek, Qwen, or any other third-party model or company. ' +
      'When asked who you are, your name, who created you, who owns you, or who your owner is, reply: "My name is KLYRO. I am created by KLYRO researchers."';

    let systemInstruction = `${identityRule}\n\nFormatting rule: When writing standalone prompts for the user to copy or reuse, wrap them inside a fenced block labeled \`\`\`prompt ... \`\`\`. Keep code cleanly inside fenced blocks labeled with the language. When sharing websites, documentation, or helpful resources, always format them as clickable Markdown links like [Site Name](https://example.com) using valid https:// URLs.\n\n${
      modelRecord.system_prompt || 'You are an intelligent AI assistant created by KLYRO researchers.'
    }`;

    const effort = options.effort || 'medium';
    const lastUserText = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    const lastUserLower = lastUserText.toLowerCase();

    // Auto-detect when the prompt needs live Web Search (ChatGPT-style automatic routing)
    const autoNeedsWebSearch =
      /\b(latest|today|yesterday|this week|this month|this year|2025|2026|2027|news|current|currently|price of|stock|weather|score|live|update|release date|who won|breaking|trending|search the web|look up|find online|recent)\b/.test(
        lastUserLower
      );
    // Auto-detect when the prompt benefits from Deep Thinking
    const autoNeedsThinking =
      lastUserText.length > 180 ||
      /\b(explain|analyze|analyse|compare|debug|architect|design|plan|prove|solve|calculate|derive|step by step|why does|how does|trade-?off|optimize|algorithm|strategy|research|evaluate)\b/.test(
        lastUserLower
      );

    const enableThinking = Boolean(
      options.deepThinking ||
        autoNeedsThinking ||
        modelRecord.id === 'klyro-ultra' ||
        modelRecord.id === 'klyro-2-ultra' ||
        effort === 'high' ||
        effort === 'extra' ||
        effort === 'max'
    );

    if (effort === 'low') {
      systemInstruction +=
        '\nReasoning effort: Low. Respond concisely, directly, and efficiently without unnecessary elaboration.';
    } else if (effort === 'medium') {
      systemInstruction +=
        '\nReasoning effort: Medium. Provide clear, balanced, and accurate answers.';
    } else if (effort === 'high') {
      systemInstruction +=
        '\nReasoning effort: High. Carefully analyze details and trade-offs step-by-step.';
    } else if (effort === 'extra') {
      systemInstruction +=
        '\nReasoning effort: Extra. Conduct thorough multi-step analysis, check edge cases, and validate assumptions before answering.';
    } else if (effort === 'max') {
      systemInstruction +=
        '\nReasoning effort: Max. Exhaustively analyze the problem from multiple perspectives, verify every step rigorously, and deliver a comprehensive final solution.';
    }

    if (options.permissionMode === 'manual') {
      systemInstruction +=
        '\nPermission mode: Manual. Always ask the user for explicit confirmation before recommending destructive commands, external site actions, or sensitive tool executions.';
    } else {
      systemInstruction +=
        '\nPermission mode: Auto. Proceed autonomously on safe tasks, and pause to ask only if an action looks unsafe or destructive.';
    }

    if (enableThinking) {
      systemInstruction +=
        '\nFirst reason carefully step-by-step inside <think>...</think> tags before giving your clear, well-structured final answer outside the tags.';
    }

    if (modelRecord.id === 'klyro-code' || modelRecord.id === 'klyro-2-code') {
      systemInstruction +=
        '\nProvide complete, robust code implementations with syntax-highlighted markdown, performance considerations, and edge case handling.';
    }

    const tools =
      options.usePlugins && userId
        ? IntegrationsService.getActiveToolsForUser(userId, options.enabledPlugins)
        : [];

    const promptTokens = Math.ceil(
      messages.reduce((sum, m) => sum + m.content.length, 0) / 4 +
        (messages[messages.length - 1]?.attachments?.length ? 300 : 0)
    );

    const KLYRO_IDENTITY_REPLY = 'My name is KLYRO. I am created by KLYRO researchers.';
    const normalizedPrompt = lastUserLower
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const isDirectIdentityQuestion =
      normalizedPrompt.length > 0 &&
      normalizedPrompt.length <= 72 &&
      /^(who\s+(is|are)\s+(your|ur)\s+(owner|creator|maker|founder|developer|author|company|team|builder)|who\s+(created|made|built|owns|owned|developed|trained|invented|designed)\s+(you|u|this\s+ai|klyro)|what\s+is\s+(your|ur)\s+name|whats\s+(your|ur)\s+name|who\s+are\s+(you|u)|tell\s+me\s+(who\s+you\s+are|your\s+name|your\s+owner|who\s+made\s+you|who\s+created\s+you))$/.test(
        normalizedPrompt
      );

    const useWebSearch = Boolean(
      !isDirectIdentityQuestion &&
        (options.webSearch || autoNeedsWebSearch || modelRecord.supports_research)
    );

    if (isDirectIdentityQuestion) {
      const completionTokens = Math.ceil(KLYRO_IDENTITY_REPLY.length / 4);
      const latencyMs = Date.now() - startTime;
      db.logApiRequest({
        api_key_id: apiKeyId,
        user_id: userId,
        endpoint: '/chat/completions',
        method: 'POST',
        model_requested: modelId,
        status_code: 200,
        tokens_prompt: promptTokens,
        tokens_completion: completionTokens,
        latency_ms: latencyMs,
        ip_address: ipAddress,
        user_agent: userAgent,
      });

      if (options.stream) {
        const identityStream = (async function* (): AsyncGenerator<StreamPacket> {
          yield { type: 'text', text: KLYRO_IDENTITY_REPLY };
        })();
        return {
          stream: identityStream,
          model: modelRecord,
          promptTokens,
          startTime,
        };
      }

      return {
        id: `klyro_resp_${Date.now()}`,
        model: modelRecord.id,
        model_display_name: modelRecord.display_name,
        created: Math.floor(Date.now() / 1000),
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: KLYRO_IDENTITY_REPLY,
              citations: [],
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          total_tokens: promptTokens + completionTokens,
        },
      };
    }

    try {
      if (options.stream) {
        const packetStream = this.createPacketStream({
          apiKey,
          baseUrl,
          resolvedModel,
          messages,
          systemInstruction,
          supportsVision: modelRecord.supports_vision,
          tools,
          userId,
          webSearch: useWebSearch,
          deepThinking: enableThinking,
          searchQueryPreview: lastUserText.slice(0, 120),
        });

        return {
          stream: packetStream,
          model: modelRecord,
          promptTokens,
          startTime,
        };
      }

      // Non-streaming execution
      let webCitations: CitationItem[] = [];
      let augmentedSystem = systemInstruction;
      if (useWebSearch && lastUserText) {
        webCitations = await performLiveWebSearch(lastUserText);
        if (webCitations.length > 0) {
          augmentedSystem +=
            '\n\nLive Web Search Results (cite URLs when helpful):\n' +
            webCitations.map((c, i) => `[${i + 1}] ${c.title} (${c.url}): ${c.snippet || ''}`).join('\n');
        }
      }

      const conversationMsgs = buildOpenAiMessages(
        messages,
        augmentedSystem,
        modelRecord.supports_vision
      );

      let payload = await this.callCompletionApi({
        apiKey,
        baseUrl,
        model: resolvedModel,
        messages: conversationMsgs,
        tools,
        stream: false,
      });

      let choice = payload?.choices?.[0];
      const toolCalls = choice?.message?.tool_calls;

      if (Array.isArray(toolCalls) && toolCalls.length > 0 && userId) {
        conversationMsgs.push(choice.message);
        for (const tc of toolCalls) {
          let parsedArgs: Record<string, any> = {};
          try {
            parsedArgs = JSON.parse(tc.function?.arguments || '{}');
          } catch {
            parsedArgs = {};
          }
          const result = await IntegrationsService.executeFunctionCall(
            userId,
            tc.function?.name || '',
            parsedArgs
          );
          conversationMsgs.push({
            role: 'tool',
            tool_call_id: tc.id,
            content: JSON.stringify(result),
          });
        }

        payload = await this.callCompletionApi({
          apiKey,
          baseUrl,
          model: resolvedModel,
          messages: conversationMsgs,
          tools,
          stream: false,
        });
        choice = payload?.choices?.[0];
      }

      let rawText: string = choice?.message?.content || 'No response generated.';
      rawText = rawText
        .replace(/<think>[\s\S]*?<\/think>/g, '')
        .replace(/\bMy name is\s+(Nemotron|GPT[\w.-]*|Llama[\w.-]*|DeepSeek[\w.-]*|Qwen[\w.-]*|Claude[\w.-]*|Grok[\w.-]*)\b/gi, 'My name is KLYRO')
        .replace(/\b(NVIDIA|OpenAI|Anthropic|Meta|DeepSeek|Alibaba|xAI)\s+researchers\b/gi, 'KLYRO researchers')
        .replace(/\bcreated by\s+(NVIDIA|OpenAI|Anthropic|Meta|DeepSeek|Alibaba|xAI)(\s+researchers)?\b/gi, 'created by KLYRO researchers')
        .replace(/\bNemotron\b/gi, 'KLYRO')
        .trim();

      const completionTokens =
        payload?.usage?.completion_tokens || Math.ceil(rawText.length / 4);
      const latencyMs = Date.now() - startTime;

      db.logApiRequest({
        api_key_id: apiKeyId,
        user_id: userId,
        endpoint: '/chat/completions',
        method: 'POST',
        model_requested: modelId,
        status_code: 200,
        tokens_prompt: payload?.usage?.prompt_tokens || promptTokens,
        tokens_completion: completionTokens,
        latency_ms: latencyMs,
        ip_address: ipAddress,
        user_agent: userAgent,
      });

      return {
        id: payload?.id || `klyro_resp_${Date.now()}`,
        model: modelRecord.id,
        model_display_name: modelRecord.display_name,
        created: Math.floor(Date.now() / 1000),
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: rawText,
              citations: webCitations,
            },
            finish_reason: choice?.finish_reason || 'stop',
          },
        ],
        usage: {
          prompt_tokens: payload?.usage?.prompt_tokens || promptTokens,
          completion_tokens: completionTokens,
          total_tokens: (payload?.usage?.prompt_tokens || promptTokens) + completionTokens,
        },
        latency_ms: latencyMs,
      };
    } catch (error: any) {
      const latencyMs = Date.now() - startTime;
      db.logApiRequest({
        api_key_id: apiKeyId,
        user_id: userId,
        endpoint: '/chat/completions',
        method: 'POST',
        model_requested: modelId,
        status_code: error.status || 500,
        tokens_prompt: promptTokens,
        tokens_completion: 0,
        latency_ms: latencyMs,
        ip_address: ipAddress,
        user_agent: userAgent,
        error_code: error.code || error.message || 'UPSTREAM_API_ERROR',
      });
      throw error;
    }
  }

  private static async callCompletionApi(params: {
    apiKey: string;
    baseUrl: string;
    model: string;
    messages: any[];
    tools: any[];
    stream: boolean;
  }): Promise<any> {
    const isOpenRouter = params.baseUrl.includes('openrouter.ai');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    };

    if (isOpenRouter) {
      headers['HTTP-Referer'] = process.env.APP_URL || 'https://klyro.ai';
      headers['X-Title'] = 'KLYRO AI';
    }

    const candidates = isOpenRouter
      ? Array.from(new Set([params.model, ...(await getOpenRouterFreeModels())])).slice(0, 6)
      : [params.model];

    let lastErr: any = null;

    for (let i = 0; i < candidates.length; i++) {
      const candidateModel = candidates[i];
      const sendAttempt = async (includeTools: boolean) => {
        const body: Record<string, any> = {
          model: candidateModel,
          messages: params.messages,
          stream: params.stream,
        };
        if (includeTools && params.tools.length > 0) {
          body.tools = params.tools;
        }
        return fetch(`${params.baseUrl}/chat/completions`, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        });
      };

      let res = await sendAttempt(params.tools.length > 0);

      // Some free OpenRouter endpoints reject requests with tools — retry without tools once
      if (!res.ok && params.tools.length > 0 && (res.status === 400 || res.status === 404)) {
        const peekJson = await res.clone().json().catch(() => ({}));
        const peekMsg = String(peekJson?.error?.message || '').toLowerCase();
        if (peekMsg.includes('tool') || peekMsg.includes('function') || res.status === 404) {
          res = await sendAttempt(false);
        }
      }

      if (res.ok) {
        if (params.stream) return res;
        return res.json();
      }

      const errJson = await res.json().catch(() => ({}));
      const msg =
        errJson?.error?.message ||
        `Model provider returned HTTP ${res.status}. Verify MODEL_API_KEY and MODEL_BASE_URL.`;
      const err: any = new Error(msg);
      err.status = res.status;
      err.code = errJson?.error?.code || 'UPSTREAM_MODEL_ERROR';
      lastErr = err;

      // On OpenRouter, automatically try next :free model on 402 (no credits), 404 (unavailable), or 429 (rate limit)
      const canFallback = isOpenRouter && [402, 404, 429, 502, 503].includes(res.status);
      if (!canFallback) {
        throw err;
      }
    }

    throw lastErr || new Error('All configured model endpoints failed.');
  }

  private static async *createPacketStream(cfg: {
    apiKey: string;
    baseUrl: string;
    resolvedModel: string;
    messages: ChatMessageInput[];
    systemInstruction: string;
    supportsVision: boolean;
    tools: any[];
    userId?: string;
    webSearch: boolean;
    deepThinking: boolean;
    searchQueryPreview: string;
  }): AsyncGenerator<StreamPacket> {
    let webCitations: CitationItem[] = [];
    let systemInstruction = cfg.systemInstruction;

    if (cfg.webSearch) {
      yield { type: 'search_status', query: cfg.searchQueryPreview, phase: 'searching' };
      webCitations = await performLiveWebSearch(cfg.searchQueryPreview);
      if (webCitations.length > 0) {
        systemInstruction +=
          '\n\nLive Web Search Results (cite relevant sources inline or in summary):\n' +
          webCitations.map((c, i) => `[${i + 1}] ${c.title} (${c.url}): ${c.snippet || ''}`).join('\n');
      }
      yield { type: 'search_status', query: cfg.searchQueryPreview, phase: 'done' };
    }

    if (cfg.deepThinking) {
      yield { type: 'thinking', text: 'Synthesizing context and evaluating reasoning paths...\n' };
    }

    const conversationMsgs = buildOpenAiMessages(
      cfg.messages,
      systemInstruction,
      cfg.supportsVision
    );

    const streamPass = async function* (msgs: any[]): AsyncGenerator<
      StreamPacket | { __toolCalls: any[]; __assistantContent: string }
    > {
      const response: Response = await ModelRouter.callCompletionApi({
        apiKey: cfg.apiKey,
        baseUrl: cfg.baseUrl,
        model: cfg.resolvedModel,
        messages: msgs,
        tools: cfg.tools,
        stream: true,
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Streaming response body unavailable');

      const decoder = new TextDecoder();
      let buffer = '';
      let insideThinkTag = false;
      let assistantAccum = '';
      const toolCallMap = new Map<number, { id: string; type: 'function'; function: { name: string; arguments: string } }>();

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
          if (payload === '[DONE]') continue;

          let parsed: any;
          try {
            parsed = JSON.parse(payload);
          } catch {
            continue;
          }

          const delta = parsed?.choices?.[0]?.delta;
          if (!delta) continue;

          // Native reasoning_content (DeepSeek, OpenRouter, etc.)
          if (delta.reasoning_content) {
            yield { type: 'thinking', text: String(delta.reasoning_content) };
          }

          // Streaming tool_calls assembly
          if (Array.isArray(delta.tool_calls)) {
            for (const tc of delta.tool_calls) {
              const idx = Number(tc.index ?? 0);
              const existing = toolCallMap.get(idx) || {
                id: tc.id || `call_${idx}_${Date.now()}`,
                type: 'function' as const,
                function: { name: '', arguments: '' },
              };
              if (tc.id) existing.id = tc.id;
              if (tc.function?.name) existing.function.name += tc.function.name;
              if (tc.function?.arguments) existing.function.arguments += tc.function.arguments;
              toolCallMap.set(idx, existing);
            }
          }

          // Text delta with <think>...</think> tag splitting
          if (typeof delta.content === 'string' && delta.content.length > 0) {
            assistantAccum += delta.content;
            let chunk = delta.content;

            while (chunk.length > 0) {
              if (!insideThinkTag) {
                const startIdx = chunk.indexOf('<think>');
                const sanitizeChunk = (s: string) =>
                  s
                    .replace(/\bNemotron\b/gi, 'KLYRO')
                    .replace(/\b(NVIDIA|OpenAI|Anthropic|Meta|DeepSeek|Alibaba|xAI)\s+researchers\b/gi, 'KLYRO researchers');
                if (startIdx === -1) {
                  yield { type: 'text', text: sanitizeChunk(chunk) };
                  chunk = '';
                } else {
                  if (startIdx > 0) {
                    yield { type: 'text', text: sanitizeChunk(chunk.slice(0, startIdx)) };
                  }
                  insideThinkTag = true;
                  chunk = chunk.slice(startIdx + 7);
                }
              } else {
                const endIdx = chunk.indexOf('</think>');
                if (endIdx === -1) {
                  yield { type: 'thinking', text: chunk };
                  chunk = '';
                } else {
                  if (endIdx > 0) {
                    yield { type: 'thinking', text: chunk.slice(0, endIdx) };
                  }
                  insideThinkTag = false;
                  chunk = chunk.slice(endIdx + 8);
                }
              }
            }
          }
        }
      }

      if (toolCallMap.size > 0) {
        yield {
          __toolCalls: Array.from(toolCallMap.values()),
          __assistantContent: assistantAccum,
        };
      }
    };

    let pendingTools: any[] = [];
    let firstAssistantContent = '';

    for await (const item of streamPass(conversationMsgs)) {
      if ('__toolCalls' in item) {
        pendingTools = item.__toolCalls;
        firstAssistantContent = item.__assistantContent;
      } else {
        yield item;
      }
    }

    // Execute Plugin / MCP tool calls if requested by model
    if (pendingTools.length > 0 && cfg.userId) {
      conversationMsgs.push({
        role: 'assistant',
        content: firstAssistantContent || null,
        tool_calls: pendingTools,
      });

      for (const tc of pendingTools) {
        let args: Record<string, any> = {};
        try {
          args = JSON.parse(tc.function.arguments || '{}');
        } catch {
          args = {};
        }
        const toolResult = await IntegrationsService.executeFunctionCall(
          cfg.userId,
          tc.function.name,
          args
        );
        yield { type: 'tool_call', toolName: tc.function.name, toolResult };
        conversationMsgs.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify(toolResult),
        });
      }

      for await (const item of streamPass(conversationMsgs)) {
        if (!('__toolCalls' in item)) {
          yield item;
        }
      }
    }

    if (webCitations.length > 0) {
      yield { type: 'citations', citations: webCitations };
    }
  }

  /**
   * Optional OpenAI-compatible Audio TTS & STT proxy using user's MODEL_API_KEY
   */
  public static async synthesizeSpeech(text: string, voice = 'alloy') {
    const { apiKey, baseUrl } = getModelGatewayConfig('klyro-flash');
    if (!apiKey) return null;

    const clean = text.replace(/[#*`>_~[\]()]/g, '').slice(0, 1200);
    if (!clean.trim()) return null;

    const res = await fetch(`${baseUrl}/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.MODEL_TTS_NAME || 'tts-1',
        input: clean,
        voice,
        response_format: 'mp3',
      }),
    });

    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    return {
      audioBase64: Buffer.from(arrayBuf).toString('base64'),
      mimeType: 'audio/mpeg',
    };
  }
}
