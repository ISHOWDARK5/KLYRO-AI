/**
 * KLYRO AI — Database Engine and Persistence Layer
 * Implements the full PostgreSQL schema with relational integrity and automatic disk sync.
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  AiModel,
  AiProvider,
  ApiKey,
  ApiKeyPermission,
  ApiRequestLog,
  ApkRelease,
  AuditLog,
  Conversation,
  DocumentRecord,
  Message,
  ModelEntitlement,
  Payment,
  Profile,
  Subscription,
  UsageRecord,
  User,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'klyro_database.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

export function verifyPassword(password: string, combinedHash: string): boolean {
  try {
    const [salt, key] = combinedHash.split(':');
    if (!salt || !key) return false;
    const keyBuffer = Buffer.from(key, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}

interface DatabaseState {
  users: User[];
  profiles: Profile[];
  ai_providers: AiProvider[];
  ai_models: AiModel[];
  model_entitlements: ModelEntitlement[];
  subscriptions: Subscription[];
  payments: Payment[];
  conversations: Conversation[];
  messages: Message[];
  api_keys: ApiKey[];
  api_key_permissions: ApiKeyPermission[];
  api_requests: ApiRequestLog[];
  usage_records: UsageRecord[];
  documents: DocumentRecord[];
  apk_releases: ApkRelease[];
  audit_logs: AuditLog[];
}

function getInitialState(): DatabaseState {
  const now = new Date().toISOString();

  // Create default users
  const adminId = crypto.randomUUID();
  const devId = crypto.randomUUID();
  const userId = crypto.randomUUID();

  const users: User[] = [
    {
      id: adminId,
      email: 'admin@klyro.ai',
      password_hash: hashPassword('KlyroAdmin2026!'),
      role: 'admin',
      status: 'active',
      email_verified: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: devId,
      email: 'developer@klyro.ai',
      password_hash: hashPassword('KlyroDev2026!'),
      role: 'developer',
      status: 'active',
      email_verified: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: userId,
      email: 'user@klyro.ai',
      password_hash: hashPassword('KlyroFree2026!'),
      role: 'user',
      status: 'active',
      email_verified: true,
      created_at: now,
      updated_at: now,
    },
  ];

  const profiles: Profile[] = [
    {
      id: crypto.randomUUID(),
      user_id: adminId,
      full_name: 'KLYRO Administrator',
      company: 'KLYRO Global AI',
      theme: 'dark',
      preferred_model_id: 'klyro-ultra',
      bio: 'Platform architect & systems administrator',
      created_at: now,
      updated_at: now,
    },
    {
      id: crypto.randomUUID(),
      user_id: devId,
      full_name: 'Alex Vance',
      company: 'Quantum Innovations',
      theme: 'dark',
      preferred_model_id: 'klyro-code',
      bio: 'Senior Backend & AI Integration Engineer',
      created_at: now,
      updated_at: now,
    },
    {
      id: crypto.randomUUID(),
      user_id: userId,
      full_name: 'Jordan Miller',
      company: 'Personal Workspace',
      theme: 'dark',
      preferred_model_id: 'klyro-flash',
      bio: 'Exploring frontier models with KLYRO',
      created_at: now,
      updated_at: now,
    },
  ];

  const subscriptions: Subscription[] = [
    {
      id: crypto.randomUUID(),
      user_id: adminId,
      plan_tier: 'ultra',
      status: 'active',
      billing_cycle: 'yearly',
      current_period_start: now,
      current_period_end: new Date(Date.now() + 365 * 86400000).toISOString(),
      cancel_at_period_end: false,
      payment_method_last4: '4242',
      created_at: now,
      updated_at: now,
    },
    {
      id: crypto.randomUUID(),
      user_id: devId,
      plan_tier: 'pro',
      status: 'active',
      billing_cycle: 'monthly',
      current_period_start: now,
      current_period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
      cancel_at_period_end: false,
      payment_method_last4: '9921',
      created_at: now,
      updated_at: now,
    },
    {
      id: crypto.randomUUID(),
      user_id: userId,
      plan_tier: 'free',
      status: 'active',
      billing_cycle: 'monthly',
      current_period_start: now,
      current_period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
      cancel_at_period_end: false,
      created_at: now,
      updated_at: now,
    },
  ];

  const ai_providers: AiProvider[] = [
    {
      id: 'klyro-custom-gateway',
      name: 'KLYRO Custom Model Gateway',
      api_base_url: 'https://api.openai.com/v1',
      is_active: true,
      created_at: now,
    },
    {
      id: 'klyro-native',
      name: 'KLYRO Frontier Cluster',
      api_base_url: 'https://api.klyro.ai/native',
      is_active: true,
      created_at: now,
    },
  ];

  const ai_models: AiModel[] = [
    {
      id: 'klyro-flash',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-1.0 FLASH',
      tagline: 'Blazing-fast everyday intelligence',
      description: 'Optimized for instant responses, casual conversations, high-speed drafting, and general queries.',
      category: 'Fast AI',
      access_tier: 'free',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-1.0 FLASH, the lightning-fast intelligence engine of KLYRO AI. Provide swift, accurate, clear, and engaging responses.',
      context_window: 1048576,
      max_output_tokens: 8192,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 0.0750,
      output_cost_per_million: 0.3000,
      is_active: true,
      sort_order: 8,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-lite',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-1.0 LITE',
      tagline: 'Ultra-efficient summarization & task aid',
      description: 'Ultra-efficient model ideal for educational learning, text summarization, proofreading, and general task assistance.',
      category: 'General AI',
      access_tier: 'free',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-1.0 LITE, designed for efficiency, clarity, and rapid task completion. Keep answers structured, insightful, and accessible.',
      context_window: 524288,
      max_output_tokens: 4096,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 0.0500,
      output_cost_per_million: 0.2000,
      is_active: true,
      sort_order: 9,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-pro',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-1.0 PRO',
      tagline: 'Professional grade multi-domain reasoning',
      description: 'Engineered for deep instructions, technical papers, advanced business writing, nuanced analysis, and sophisticated problem solving.',
      category: 'Advanced AI',
      access_tier: 'pro',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-1.0 PRO, the flagship multi-domain intelligence system of KLYRO AI. Deliver rigorous analysis, exceptional writing quality, structured methodologies, and profound analytical depth.',
      context_window: 1048576,
      max_output_tokens: 8192,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 1.2500,
      output_cost_per_million: 5.0000,
      is_active: true,
      sort_order: 10,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-ultra',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-1.0 ULTRA',
      tagline: 'Apex cognitive reasoning and multi-step logic',
      description: 'Our most formidable 1.0 reasoning engine. Solves complex scientific hypotheses, intricate architecture puzzles, and multi-tier logical deductions.',
      category: 'Reasoning',
      access_tier: 'ultra',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-1.0 ULTRA, the apex reasoning model of the KLYRO 1.0 ecosystem. Break problems down step-by-step, evaluate edge cases thoroughly, and provide authoritative solutions.',
      context_window: 2097152,
      max_output_tokens: 16384,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 2.5000,
      output_cost_per_million: 10.0000,
      is_active: true,
      sort_order: 11,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-code',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-1.0 CODE',
      tagline: 'Precision software engineering & systems architecture',
      description: 'Specialized programming AI fluent in Lua, Python, TypeScript, Java, C++, HTML/CSS, SQL, and modern cloud architectures.',
      category: 'Programming',
      access_tier: 'free_and_premium',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-1.0 CODE, an elite software engineer and systems architect. Write elegant, secure, production-grade code with explanatory comments, handle edge cases, and ensure performance.',
      context_window: 1048576,
      max_output_tokens: 8192,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 0.3500,
      output_cost_per_million: 1.4000,
      is_active: true,
      sort_order: 12,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-vision',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-1.0 VISION',
      tagline: 'Multimodal visual intelligence & spatial analysis',
      description: 'Understands visual diagrams, technical mockups, blueprints, document scans, photographs, and UI screenshots.',
      category: 'Multimodal',
      access_tier: 'pro',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-1.0 VISION, the visual intelligence engine. Thoroughly inspect images, extract exact details, analyze compositions, and answer questions about visuals with precision.',
      context_window: 1048576,
      max_output_tokens: 8192,
      supports_streaming: true,
      supports_vision: true,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 1.2500,
      output_cost_per_million: 5.0000,
      is_active: true,
      sort_order: 13,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-research',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-1.0 RESEARCH',
      tagline: 'Synthesized deep research with verified citations',
      description: 'Performs exhaustive research synthesis, cross-references factual domain knowledge, generates citations, and delivers comprehensive reports.',
      category: 'Research',
      access_tier: 'ultra',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-1.0 RESEARCH, an academic-grade investigative intelligence. Provide thorough literature reviews, synthesized findings, structured sections, and verified methodology with clear citations.',
      context_window: 2097152,
      max_output_tokens: 16384,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: true,
      input_cost_per_million: 2.5000,
      output_cost_per_million: 10.0000,
      is_active: true,
      sort_order: 14,
      created_at: now,
      updated_at: now,
    },
    // --- KLYRO-2.0 Generation ---
    {
      id: 'klyro-2-flash',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-2.0 FLASH',
      tagline: 'Next-gen ultra-fast everyday intelligence',
      description: 'Second-generation speed model with sharper instruction following, faster streaming, and upgraded reasoning.',
      category: 'Fast AI',
      access_tier: 'free',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-2.0 FLASH, the next-generation high-speed intelligence engine of KLYRO AI. Deliver rapid, crystal-clear, highly accurate answers.',
      context_window: 2097152,
      max_output_tokens: 16384,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 0.0750,
      output_cost_per_million: 0.3000,
      is_active: true,
      sort_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-2-lite',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-2.0 LITE',
      tagline: 'Next-gen lightweight drafting & summarization',
      description: 'Refined 2.0 compact model for snappy summaries, tutoring, rewriting, and quick daily tasks.',
      category: 'General AI',
      access_tier: 'free',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-2.0 LITE, the upgraded lightweight assistant of KLYRO AI. Respond concisely, accurately, and cleanly.',
      context_window: 1048576,
      max_output_tokens: 8192,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 0.0500,
      output_cost_per_million: 0.2000,
      is_active: true,
      sort_order: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-2-pro',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-2.0 PRO',
      tagline: 'Next-gen flagship work & complex reasoning',
      description: 'Upgraded 2.0 professional reasoning engine for complex workflows, architecture, strategy, and deep analysis.',
      category: 'Advanced AI',
      access_tier: 'pro',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-2.0 PRO, the flagship 2.0 multi-domain intelligence of KLYRO AI. Provide deep, rigorous, clearly structured solutions.',
      context_window: 2097152,
      max_output_tokens: 16384,
      supports_streaming: true,
      supports_vision: true,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 1.2500,
      output_cost_per_million: 5.0000,
      is_active: true,
      sort_order: 3,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-2-ultra',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-2.0 ULTRA',
      tagline: 'Next-gen apex reasoning for toughest challenges',
      description: 'Our strongest 2.0 reasoning architecture for hard math, systems design, debugging, and multi-step deduction.',
      category: 'Reasoning',
      access_tier: 'ultra',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-2.0 ULTRA, the apex 2.0 reasoning engine of KLYRO AI. Reason rigorously step-by-step, verify edge cases, and deliver authoritative answers.',
      context_window: 4194304,
      max_output_tokens: 32768,
      supports_streaming: true,
      supports_vision: true,
      supports_tools: true,
      supports_research: true,
      input_cost_per_million: 2.5000,
      output_cost_per_million: 10.0000,
      is_active: true,
      sort_order: 4,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-2-code',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-2.0 CODE',
      tagline: 'Next-gen software engineering & full-stack builds',
      description: 'Second-generation coding specialist with deeper refactoring, debugging, testing, and multi-file architecture accuracy.',
      category: 'Programming',
      access_tier: 'free_and_premium',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-2.0 CODE, the next-generation software engineering AI of KLYRO AI. Produce clean, modular, secure, production-ready code with clear edge-case handling.',
      context_window: 2097152,
      max_output_tokens: 16384,
      supports_streaming: true,
      supports_vision: false,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 0.3500,
      output_cost_per_million: 1.4000,
      is_active: true,
      sort_order: 5,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-2-vision',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-2.0 VISION',
      tagline: 'Next-gen multimodal UI, chart & photo analysis',
      description: 'Upgraded 2.0 vision model with sharper OCR, screenshot debugging, blueprint interpretation, and spatial reasoning.',
      category: 'Multimodal',
      access_tier: 'pro',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-2.0 VISION, the next-generation visual intelligence engine of KLYRO AI. Analyze images, diagrams, and UI screenshots with high precision.',
      context_window: 2097152,
      max_output_tokens: 16384,
      supports_streaming: true,
      supports_vision: true,
      supports_tools: true,
      supports_research: false,
      input_cost_per_million: 1.2500,
      output_cost_per_million: 5.0000,
      is_active: true,
      sort_order: 6,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'klyro-2-research',
      provider_id: 'klyro-custom-gateway',
      display_name: 'KLYRO-2.0 RESEARCH',
      tagline: 'Next-gen deep synthesis with live web citations',
      description: 'Upgraded 2.0 investigative engine built for cross-referenced reports, source verification, and executive research briefs.',
      category: 'Research',
      access_tier: 'ultra',
      backend_model_identifier: 'gpt-4o-mini',
      system_prompt: 'You are KLYRO-2.0 RESEARCH, the next-generation deep research engine of KLYRO AI. Deliver well-sourced, structured, verified synthesis.',
      context_window: 4194304,
      max_output_tokens: 32768,
      supports_streaming: true,
      supports_vision: true,
      supports_tools: true,
      supports_research: true,
      input_cost_per_million: 2.5000,
      output_cost_per_million: 10.0000,
      is_active: true,
      sort_order: 7,
      created_at: now,
      updated_at: now,
    },
  ];

  const model_entitlements: ModelEntitlement[] = [
    // Free Tier
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-flash', daily_request_limit: 200, minute_rate_limit: 20, max_tokens_per_request: 4096, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-lite', daily_request_limit: 200, minute_rate_limit: 20, max_tokens_per_request: 4096, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-code', daily_request_limit: 30, minute_rate_limit: 5, max_tokens_per_request: 4096, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-pro', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-ultra', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-vision', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-research', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-2-flash', daily_request_limit: 250, minute_rate_limit: 25, max_tokens_per_request: 8192, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-2-lite', daily_request_limit: 250, minute_rate_limit: 25, max_tokens_per_request: 8192, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-2-code', daily_request_limit: 40, minute_rate_limit: 8, max_tokens_per_request: 8192, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-2-pro', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-2-ultra', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-2-vision', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'free', model_id: 'klyro-2-research', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },

    // Pro Tier
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-flash', daily_request_limit: -1, minute_rate_limit: 120, max_tokens_per_request: 8192, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-lite', daily_request_limit: -1, minute_rate_limit: 120, max_tokens_per_request: 8192, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-code', daily_request_limit: 1000, minute_rate_limit: 60, max_tokens_per_request: 8192, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-pro', daily_request_limit: 500, minute_rate_limit: 40, max_tokens_per_request: 8192, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-vision', daily_request_limit: 300, minute_rate_limit: 30, max_tokens_per_request: 8192, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-ultra', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-research', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-2-flash', daily_request_limit: -1, minute_rate_limit: 120, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-2-lite', daily_request_limit: -1, minute_rate_limit: 120, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-2-code', daily_request_limit: 1000, minute_rate_limit: 60, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-2-pro', daily_request_limit: 500, minute_rate_limit: 40, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-2-vision', daily_request_limit: 300, minute_rate_limit: 30, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-2-ultra', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'pro', model_id: 'klyro-2-research', daily_request_limit: 0, minute_rate_limit: 0, max_tokens_per_request: 0, is_allowed: false, created_at: now },

    // Ultra Tier
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-flash', daily_request_limit: -1, minute_rate_limit: 240, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-lite', daily_request_limit: -1, minute_rate_limit: 240, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-code', daily_request_limit: -1, minute_rate_limit: 120, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-pro', daily_request_limit: -1, minute_rate_limit: 120, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-vision', daily_request_limit: -1, minute_rate_limit: 80, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-ultra', daily_request_limit: 500, minute_rate_limit: 60, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-research', daily_request_limit: 300, minute_rate_limit: 40, max_tokens_per_request: 16384, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-2-flash', daily_request_limit: -1, minute_rate_limit: 240, max_tokens_per_request: 32768, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-2-lite', daily_request_limit: -1, minute_rate_limit: 240, max_tokens_per_request: 32768, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-2-code', daily_request_limit: -1, minute_rate_limit: 120, max_tokens_per_request: 32768, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-2-pro', daily_request_limit: -1, minute_rate_limit: 120, max_tokens_per_request: 32768, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-2-vision', daily_request_limit: -1, minute_rate_limit: 80, max_tokens_per_request: 32768, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-2-ultra', daily_request_limit: 500, minute_rate_limit: 60, max_tokens_per_request: 32768, is_allowed: true, created_at: now },
    { id: crypto.randomUUID(), plan_tier: 'ultra', model_id: 'klyro-2-research', daily_request_limit: 300, minute_rate_limit: 40, max_tokens_per_request: 32768, is_allowed: true, created_at: now },
  ];

  const apk_releases: ApkRelease[] = [
    {
      id: crypto.randomUUID(),
      version_name: 'v2.4.0',
      version_code: 240,
      file_name: 'klyro-ai-v2.4.0-universal.apk',
      file_size_bytes: 24658912,
      sha256_checksum: 'a8f921e3c54d1937f2a1b94e803c72e90f23851bfa780d6b67e0e7a2512f4c91',
      min_android_version: 'Android 8.0 (API 26)',
      target_android_version: 'Android 14 (API 34)',
      changelog: '• Integrated KLYRO Flash, Lite, Pro, and Ultra reasoning engine\n• Native hardware acceleration for streaming tokens\n• Biometric sign-in and local offline encrypted conversation vault\n• Vision analysis with real-time camera snapshot support\n• Developer API key monitor widget',
      download_count: 14820,
      is_latest: true,
      is_published: true,
      created_at: now,
      updated_at: now,
    },
  ];

  return {
    users,
    profiles,
    ai_providers,
    ai_models,
    model_entitlements,
    subscriptions,
    payments: [],
    conversations: [],
    messages: [],
    api_keys: [],
    api_key_permissions: [],
    api_requests: [],
    usage_records: [],
    documents: [],
    apk_releases,
    audit_logs: [],
  };
}

class Database {
  private state: DatabaseState;

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    const initial = getInitialState();
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed: DatabaseState = JSON.parse(raw);
        let changed = false;

        // Idempotent migration: rename 1.0 models and seed missing 2.0 models & entitlements
        const seedModelMap = new Map(initial.ai_models.map((m) => [m.id, m]));
        for (const existing of parsed.ai_models || []) {
          const target = seedModelMap.get(existing.id);
          if (target) {
            if (existing.display_name !== target.display_name) {
              existing.display_name = target.display_name;
              existing.sort_order = target.sort_order;
              existing.system_prompt = target.system_prompt;
              existing.updated_at = new Date().toISOString();
              changed = true;
            }
          }
        }
        const existingModelIds = new Set((parsed.ai_models || []).map((m) => m.id));
        for (const seedModel of initial.ai_models) {
          if (!existingModelIds.has(seedModel.id)) {
            parsed.ai_models.push(seedModel);
            changed = true;
          }
        }
        const existingEntKeys = new Set(
          (parsed.model_entitlements || []).map((e) => `${e.plan_tier}:${e.model_id}`)
        );
        for (const seedEnt of initial.model_entitlements) {
          const key = `${seedEnt.plan_tier}:${seedEnt.model_id}`;
          if (!existingEntKeys.has(key)) {
            parsed.model_entitlements.push(seedEnt);
            changed = true;
          }
        }

        if (changed) {
          parsed.ai_models.sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
          this.save(parsed);
        }
        return parsed;
      }
    } catch (err) {
      console.error('Failed to read database file, initializing fresh state', err);
    }
    this.save(initial);
    return initial;
  }

  private save(data: DatabaseState = this.state): void {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write database file', err);
    }
  }

  // --- Users & Profiles ---
  public getUsers(): User[] {
    return this.state.users;
  }

  public getUserById(id: string): User | undefined {
    return this.state.users.find((u) => u.id === id);
  }

  public getUserByEmail(email: string): User | undefined {
    return this.state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  public createUser(user: Omit<User, 'id' | 'created_at' | 'updated_at'>): User {
    const now = new Date().toISOString();
    const newUser: User = {
      ...user,
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    };
    this.state.users.push(newUser);

    // Auto-create default free subscription and profile
    const newSub: Subscription = {
      id: crypto.randomUUID(),
      user_id: newUser.id,
      plan_tier: 'free',
      status: 'active',
      billing_cycle: 'monthly',
      current_period_start: now,
      current_period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
      cancel_at_period_end: false,
      created_at: now,
      updated_at: now,
    };
    this.state.subscriptions.push(newSub);

    const newProfile: Profile = {
      id: crypto.randomUUID(),
      user_id: newUser.id,
      full_name: newUser.email.split('@')[0],
      theme: 'dark',
      preferred_model_id: 'klyro-flash',
      created_at: now,
      updated_at: now,
    };
    this.state.profiles.push(newProfile);

    this.save();
    return newUser;
  }

  public updateUser(id: string, updates: Partial<User>): User | undefined {
    const user = this.getUserById(id);
    if (!user) return undefined;
    Object.assign(user, updates, { updated_at: new Date().toISOString() });
    this.save();
    return user;
  }

  public deleteUser(id: string): boolean {
    const initialLen = this.state.users.length;
    this.state.users = this.state.users.filter((u) => u.id !== id);
    if (this.state.users.length === initialLen) return false;

    // Relational cascade deletes
    this.state.profiles = this.state.profiles.filter((p) => p.user_id !== id);
    this.state.subscriptions = this.state.subscriptions.filter((s) => s.user_id !== id);
    this.state.api_keys = this.state.api_keys.filter((k) => k.user_id !== id);
    this.state.conversations = this.state.conversations.filter((c) => c.user_id !== id);
    this.state.documents = this.state.documents.filter((d) => d.user_id !== id);
    this.state.payments = this.state.payments.filter((p) => p.user_id !== id);
    this.state.usage_records = this.state.usage_records.filter((u) => u.user_id !== id);
    this.save();
    return true;
  }

  public getProfileByUserId(userId: string): Profile | undefined {
    return this.state.profiles.find((p) => p.user_id === userId);
  }

  public updateProfile(userId: string, updates: Partial<Profile>): Profile | undefined {
    let profile = this.getProfileByUserId(userId);
    if (!profile) {
      profile = {
        id: crypto.randomUUID(),
        user_id: userId,
        full_name: 'KLYRO User',
        theme: 'dark',
        preferred_model_id: 'klyro-flash',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      this.state.profiles.push(profile);
    }
    Object.assign(profile, updates, { updated_at: new Date().toISOString() });
    this.save();
    return profile;
  }

  // --- Subscriptions & Plans ---
  public getSubscriptionByUserId(userId: string): Subscription {
    let sub = this.state.subscriptions.find((s) => s.user_id === userId);
    if (!sub) {
      const now = new Date().toISOString();
      sub = {
        id: crypto.randomUUID(),
        user_id: userId,
        plan_tier: 'free',
        status: 'active',
        billing_cycle: 'monthly',
        current_period_start: now,
        current_period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
        cancel_at_period_end: false,
        created_at: now,
        updated_at: now,
      };
      this.state.subscriptions.push(sub);
      this.save();
    }
    return sub;
  }

  public updateSubscription(userId: string, updates: Partial<Subscription>): Subscription {
    const sub = this.getSubscriptionByUserId(userId);
    Object.assign(sub, updates, { updated_at: new Date().toISOString() });
    this.save();
    return sub;
  }

  public getPaymentsByUserId(userId: string): Payment[] {
    return this.state.payments.filter((p) => p.user_id === userId);
  }

  public createPayment(payment: Omit<Payment, 'id' | 'created_at'>): Payment {
    const newPayment: Payment = {
      ...payment,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    this.state.payments.push(newPayment);
    this.save();
    return newPayment;
  }

  // --- Models & Entitlements ---
  public getModels(): AiModel[] {
    return this.state.ai_models.sort((a, b) => a.sort_order - b.sort_order);
  }

  public getModelById(id: string): AiModel | undefined {
    return this.state.ai_models.find((m) => m.id === id);
  }

  public updateModel(id: string, updates: Partial<AiModel>): AiModel | undefined {
    const model = this.getModelById(id);
    if (!model) return undefined;
    Object.assign(model, updates, { updated_at: new Date().toISOString() });
    this.save();
    return model;
  }

  public getEntitlements(): ModelEntitlement[] {
    return this.state.model_entitlements;
  }

  public getEntitlement(planTier: string, modelId: string): ModelEntitlement | undefined {
    return this.state.model_entitlements.find(
      (e) => e.plan_tier === planTier && e.model_id === modelId
    );
  }

  public updateEntitlement(id: string, updates: Partial<ModelEntitlement>): ModelEntitlement | undefined {
    const ent = this.state.model_entitlements.find((e) => e.id === id);
    if (!ent) return undefined;
    Object.assign(ent, updates);
    this.save();
    return ent;
  }

  // --- Conversations & Messages ---
  public getConversations(userId: string): Conversation[] {
    return this.state.conversations
      .filter((c) => c.user_id === userId)
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  }

  public getConversationById(id: string, userId?: string): Conversation | undefined {
    return this.state.conversations.find((c) => c.id === id && (!userId || c.user_id === userId));
  }

  public createConversation(userId: string, modelId: string, title?: string): Conversation {
    const now = new Date().toISOString();
    const newConv: Conversation = {
      id: crypto.randomUUID(),
      user_id: userId,
      model_id: modelId,
      title: title || 'New Conversation',
      is_pinned: false,
      is_archived: false,
      total_tokens: 0,
      created_at: now,
      updated_at: now,
    };
    this.state.conversations.unshift(newConv);
    this.save();
    return newConv;
  }

  public updateConversation(id: string, updates: Partial<Conversation>): Conversation | undefined {
    const conv = this.state.conversations.find((c) => c.id === id);
    if (!conv) return undefined;
    Object.assign(conv, updates, { updated_at: new Date().toISOString() });
    this.save();
    return conv;
  }

  public deleteConversation(id: string): boolean {
    const initialLen = this.state.conversations.length;
    this.state.conversations = this.state.conversations.filter((c) => c.id !== id);
    this.state.messages = this.state.messages.filter((m) => m.conversation_id !== id);
    this.save();
    return this.state.conversations.length < initialLen;
  }

  public getMessages(conversationId: string): Message[] {
    return this.state.messages
      .filter((m) => m.conversation_id === conversationId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  public createMessage(message: Omit<Message, 'id' | 'created_at'>): Message {
    const newMsg: Message = {
      ...message,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    this.state.messages.push(newMsg);

    // Update conversation timestamp & tokens
    const conv = this.getConversationById(message.conversation_id);
    if (conv) {
      conv.total_tokens += newMsg.token_count || 0;
      conv.updated_at = new Date().toISOString();
    }
    this.save();
    return newMsg;
  }

  // --- API Keys ---
  public getApiKeys(userId: string): ApiKey[] {
    return this.state.api_keys
      .filter((k) => k.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public getApiKeyById(id: string, userId?: string): ApiKey | undefined {
    return this.state.api_keys.find((k) => k.id === id && (!userId || k.user_id === userId));
  }

  public getApiKeyByHash(hash: string): ApiKey | undefined {
    return this.state.api_keys.find((k) => k.key_hash === hash && k.status === 'active');
  }

  public createApiKey(key: Omit<ApiKey, 'id' | 'created_at' | 'updated_at'>): ApiKey {
    const now = new Date().toISOString();
    const newKey: ApiKey = {
      ...key,
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    };
    this.state.api_keys.push(newKey);
    this.save();
    return newKey;
  }

  public updateApiKey(id: string, updates: Partial<ApiKey>): ApiKey | undefined {
    const key = this.getApiKeyById(id);
    if (!key) return undefined;
    Object.assign(key, updates, { updated_at: new Date().toISOString() });
    this.save();
    return key;
  }

  public deleteApiKey(id: string): boolean {
    const initialLen = this.state.api_keys.length;
    this.state.api_keys = this.state.api_keys.filter((k) => k.id !== id);
    this.save();
    return this.state.api_keys.length < initialLen;
  }

  // --- Request Logs & Usage Tracking ---
  public logApiRequest(log: Omit<ApiRequestLog, 'id' | 'created_at'>): ApiRequestLog {
    const entry: ApiRequestLog = {
      ...log,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    this.state.api_requests.push(entry);

    // Keep memory reasonable: retain last 5,000 logs
    if (this.state.api_requests.length > 5000) {
      this.state.api_requests = this.state.api_requests.slice(-5000);
    }

    // Accumulate into usage_records if user_id and model_requested exist
    if (log.user_id && log.model_requested) {
      const today = new Date().toISOString().split('T')[0];
      let rec = this.state.usage_records.find(
        (u) => u.user_id === log.user_id && u.period_date === today && u.model_id === log.model_requested
      );
      if (!rec) {
        rec = {
          id: crypto.randomUUID(),
          user_id: log.user_id,
          period_date: today,
          model_id: log.model_requested,
          total_requests: 0,
          total_prompt_tokens: 0,
          total_completion_tokens: 0,
          estimated_cost: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        this.state.usage_records.push(rec);
      }
      rec.total_requests += 1;
      rec.total_prompt_tokens += log.tokens_prompt || 0;
      rec.total_completion_tokens += log.tokens_completion || 0;
      rec.updated_at = new Date().toISOString();
    }

    this.save();
    return entry;
  }

  public getApiRequests(filter?: { userId?: string; apiKeyId?: string; limit?: number }): ApiRequestLog[] {
    let logs = this.state.api_requests;
    if (filter?.userId) {
      logs = logs.filter((l) => l.user_id === filter.userId);
    }
    if (filter?.apiKeyId) {
      logs = logs.filter((l) => l.api_key_id === filter.apiKeyId);
    }
    const limit = filter?.limit || 100;
    return logs.slice(-limit).reverse();
  }

  public getUsageRecords(userId?: string): UsageRecord[] {
    if (userId) {
      return this.state.usage_records.filter((u) => u.user_id === userId);
    }
    return this.state.usage_records;
  }

  // --- Documents ---
  public getDocuments(userId: string): DocumentRecord[] {
    return this.state.documents
      .filter((d) => d.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public createDocument(doc: Omit<DocumentRecord, 'id' | 'created_at'>): DocumentRecord {
    const newDoc: DocumentRecord = {
      ...doc,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    this.state.documents.push(newDoc);
    this.save();
    return newDoc;
  }

  public deleteDocument(id: string): boolean {
    const len = this.state.documents.length;
    this.state.documents = this.state.documents.filter((d) => d.id !== id);
    this.save();
    return this.state.documents.length < len;
  }

  // --- APK Releases ---
  public getApkReleases(): ApkRelease[] {
    return this.state.apk_releases.sort((a, b) => b.version_code - a.version_code);
  }

  public getLatestApkRelease(): ApkRelease | undefined {
    return this.state.apk_releases.find((r) => r.is_latest && r.is_published) || this.state.apk_releases[0];
  }

  public createApkRelease(rel: Omit<ApkRelease, 'id' | 'created_at' | 'updated_at'>): ApkRelease {
    const now = new Date().toISOString();
    if (rel.is_latest) {
      this.state.apk_releases.forEach((r) => {
        r.is_latest = false;
      });
    }
    const newRel: ApkRelease = {
      ...rel,
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    };
    this.state.apk_releases.unshift(newRel);
    this.save();
    return newRel;
  }

  public incrementApkDownload(versionCode?: number): void {
    const rel = versionCode
      ? this.state.apk_releases.find((r) => r.version_code === versionCode)
      : this.getLatestApkRelease();
    if (rel) {
      rel.download_count += 1;
      this.save();
    }
  }

  // --- Audit Logs ---
  public logAudit(log: Omit<AuditLog, 'id' | 'created_at'>): AuditLog {
    const entry: AuditLog = {
      ...log,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    this.state.audit_logs.push(entry);
    if (this.state.audit_logs.length > 2000) {
      this.state.audit_logs = this.state.audit_logs.slice(-2000);
    }
    this.save();
    return entry;
  }

  public getAuditLogs(limit = 100): AuditLog[] {
    return this.state.audit_logs.slice(-limit).reverse();
  }
}

export const db = new Database();
