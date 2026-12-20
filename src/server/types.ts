/**
 * KLYRO AI — Core Types and Domain Interfaces
 */

export type UserRole = 'user' | 'developer' | 'admin' | 'superadmin';
export type UserStatus = 'active' | 'suspended' | 'pending_verification' | 'deactivated';
export type PlanTier = 'free' | 'pro' | 'ultra';
export type SubscriptionStatus = 'active' | 'past_due' | 'canceled' | 'trialing';
export type BillingCycle = 'monthly' | 'yearly';
export type MessageRole = 'user' | 'assistant' | 'system';
export type ApiKeyStatus = 'active' | 'revoked' | 'expired';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  status: UserStatus;
  email_verified: boolean;
  verification_token?: string;
  reset_password_token?: string;
  reset_password_expires?: string;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url?: string;
  company?: string;
  theme: string;
  preferred_model_id: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}

export interface AiProvider {
  id: string;
  name: string;
  api_base_url?: string;
  is_active: boolean;
  created_at: string;
}

export interface AiModel {
  id: string;
  provider_id: string;
  display_name: string;
  tagline: string;
  description: string;
  category: 'Fast AI' | 'General AI' | 'Advanced AI' | 'Reasoning' | 'Programming' | 'Multimodal' | 'Research';
  access_tier: 'free' | 'pro' | 'ultra' | 'free_and_premium';
  backend_model_identifier: string;
  system_prompt?: string;
  context_window: number;
  max_output_tokens: number;
  supports_streaming: boolean;
  supports_vision: boolean;
  supports_tools: boolean;
  supports_research: boolean;
  input_cost_per_million: number;
  output_cost_per_million: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ModelEntitlement {
  id: string;
  plan_tier: PlanTier;
  model_id: string;
  daily_request_limit: number; // -1 for unlimited
  minute_rate_limit: number;
  max_tokens_per_request: number;
  is_allowed: boolean;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_tier: PlanTier;
  status: SubscriptionStatus;
  billing_cycle: BillingCycle;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  payment_method_last4?: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  subscription_id?: string;
  user_id: string;
  amount_cents: number;
  currency: string;
  status: 'succeeded' | 'pending' | 'failed' | 'refunded';
  payment_provider: string;
  transaction_id: string;
  receipt_url?: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  model_id: string;
  title: string;
  is_pinned: boolean;
  is_archived: boolean;
  total_tokens: number;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  model_used?: string;
  token_count: number;
  citations?: Array<{ title: string; url: string; snippet?: string }>;
  attachments?: Array<{ name: string; type: string; url?: string; data?: string }>;
  created_at: string;
}

export interface ApiKey {
  id: string;
  user_id: string;
  key_name: string;
  description?: string;
  key_prefix: string;
  key_hash: string;
  access_tier: PlanTier;
  allowed_models: string[];
  rate_limit_per_minute: number;
  daily_request_limit: number;
  status: ApiKeyStatus;
  last_used_at?: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ApiKeyPermission {
  id: string;
  api_key_id: string;
  permission_scope: string;
  created_at: string;
}

export interface ApiRequestLog {
  id: string;
  api_key_id?: string;
  user_id?: string;
  endpoint: string;
  method: string;
  model_requested?: string;
  status_code: number;
  tokens_prompt: number;
  tokens_completion: number;
  latency_ms: number;
  ip_address?: string;
  user_agent?: string;
  error_code?: string;
  created_at: string;
}

export interface UsageRecord {
  id: string;
  user_id: string;
  period_date: string;
  model_id: string;
  total_requests: number;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  estimated_cost: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentRecord {
  id: string;
  user_id: string;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  file_content_text?: string;
  summary?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface ApkRelease {
  id: string;
  version_name: string;
  version_code: number;
  file_name: string;
  file_size_bytes: number;
  sha256_checksum: string;
  min_android_version: string;
  target_android_version: string;
  changelog: string;
  download_count: number;
  is_latest: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details?: Record<string, unknown>;
  ip_address?: string;
  created_at: string;
}
