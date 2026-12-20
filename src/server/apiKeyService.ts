/**
 * KLYRO AI — Developer API Key Management Service
 * Cryptographically generates, hashes, rotates, and validates API keys.
 */

import crypto from 'crypto';
import { db } from './db.ts';
import { ApiKey, PlanTier } from './types.ts';

export interface CreateKeyInput {
  userId: string;
  keyName: string;
  description?: string;
  allowedModels?: string[];
  expiresInDays?: number;
}

export interface GeneratedKeyResponse {
  apiKey: ApiKey;
  rawSecret: string; // ONLY returned once upon generation
}

export class ApiKeyService {
  /**
   * Hashes the raw API key for secure verification and storage.
   */
  public static hashKey(rawKey: string): string {
    return crypto.createHash('sha256').update(rawKey).digest('hex');
  }

  /**
   * Generates a new cryptographically secure API key.
   * Format: klyro_live_<32 hex chars>
   */
  public static generateKey(input: CreateKeyInput): GeneratedKeyResponse {
    const rawEntropy = crypto.randomBytes(24).toString('hex');
    const rawSecret = `klyro_live_${rawEntropy}`;
    const keyHash = this.hashKey(rawSecret);
    const keyPrefix = rawSecret.slice(0, 16) + '...';

    const sub = db.getSubscriptionByUserId(input.userId);
    const accessTier: PlanTier = sub?.status === 'active' ? sub.plan_tier : 'free';

    let expiresAt: string | undefined = undefined;
    if (input.expiresInDays && input.expiresInDays > 0) {
      expiresAt = new Date(Date.now() + input.expiresInDays * 86400000).toISOString();
    }

    const apiKey = db.createApiKey({
      user_id: input.userId,
      key_name: input.keyName,
      description: input.description,
      key_prefix: keyPrefix,
      key_hash: keyHash,
      access_tier: accessTier,
      allowed_models: input.allowedModels && input.allowedModels.length ? input.allowedModels : ['*'],
      rate_limit_per_minute: accessTier === 'ultra' ? 240 : accessTier === 'pro' ? 120 : 20,
      daily_request_limit: accessTier === 'ultra' ? -1 : accessTier === 'pro' ? 5000 : 200,
      status: 'active',
      expires_at: expiresAt,
    });

    db.logAudit({
      user_id: input.userId,
      action: 'API_KEY_CREATED',
      entity_type: 'api_key',
      entity_id: apiKey.id,
      details: { key_name: apiKey.key_name, prefix: keyPrefix },
    });

    return {
      apiKey,
      rawSecret,
    };
  }

  /**
   * Validates an incoming Authorization: Bearer <key> token.
   */
  public static validateKey(rawKey: string): { valid: boolean; apiKey?: ApiKey; error?: string } {
    if (!rawKey.startsWith('klyro_live_')) {
      return { valid: false, error: 'Invalid API key format. Expected klyro_live_...' };
    }

    const hash = this.hashKey(rawKey);
    const apiKey = db.getApiKeyByHash(hash);

    if (!apiKey) {
      return { valid: false, error: 'API key not recognized or invalid.' };
    }

    if (apiKey.status !== 'active') {
      return { valid: false, error: `API key has been ${apiKey.status}.` };
    }

    if (apiKey.expires_at && new Date(apiKey.expires_at).getTime() < Date.now()) {
      db.updateApiKey(apiKey.id, { status: 'expired' });
      return { valid: false, error: 'API key has expired.' };
    }

    // Refresh last used timestamp
    db.updateApiKey(apiKey.id, { last_used_at: new Date().toISOString() });

    return { valid: true, apiKey };
  }

  /**
   * Rotates an existing key: invalidates old hash and issues a new secret.
   */
  public static rotateKey(keyId: string, userId: string): GeneratedKeyResponse | null {
    const existing = db.getApiKeyById(keyId, userId);
    if (!existing) return null;

    const rawEntropy = crypto.randomBytes(24).toString('hex');
    const newSecret = `klyro_live_${rawEntropy}`;
    const newHash = this.hashKey(newSecret);
    const newPrefix = newSecret.slice(0, 16) + '...';

    const updated = db.updateApiKey(keyId, {
      key_hash: newHash,
      key_prefix: newPrefix,
      status: 'active',
      last_used_at: undefined,
    });

    if (!updated) return null;

    db.logAudit({
      user_id: userId,
      action: 'API_KEY_ROTATED',
      entity_type: 'api_key',
      entity_id: keyId,
      details: { new_prefix: newPrefix },
    });

    return {
      apiKey: updated,
      rawSecret: newSecret,
    };
  }

  /**
   * Revoke an API key permanently.
   */
  public static revokeKey(keyId: string, userId: string): boolean {
    const existing = db.getApiKeyById(keyId, userId);
    if (!existing) return false;

    db.updateApiKey(keyId, { status: 'revoked' });
    db.logAudit({
      user_id: userId,
      action: 'API_KEY_REVOKED',
      entity_type: 'api_key',
      entity_id: keyId,
    });
    return true;
  }
}
