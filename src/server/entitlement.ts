/**
 * KLYRO AI — Centralized Entitlement & Subscription Verification Service
 * Enforces server-side authorization across user roles, active subscriptions,
 * API key permissions, model tier gates, and rate/quota limits.
 */

import { db } from './db.ts';
import { ApiKey, PlanTier, Subscription, User } from './types.ts';

// In-memory rate limiting tracking: key -> timestamps array
const rateLimitMap = new Map<string, number[]>();

export type EntitlementErrorCode =
  | 'UNAUTHORIZED'
  | 'ACCOUNT_SUSPENDED'
  | 'SUBSCRIPTION_INACTIVE'
  | 'PREMIUM_ACCESS_REQUIRED'
  | 'API_KEY_INVALID'
  | 'API_KEY_MODEL_FORBIDDEN'
  | 'RATE_LIMIT_EXCEEDED'
  | 'DAILY_QUOTA_EXCEEDED'
  | 'MODEL_NOT_FOUND'
  | 'MODEL_DISABLED';

export interface StandardizedErrorPayload {
  error: {
    code: EntitlementErrorCode | string;
    message: string;
    status: number;
    details?: Record<string, unknown>;
  };
}

export interface EntitlementCheckResult {
  allowed: boolean;
  httpStatus: number;
  code?: EntitlementErrorCode;
  message?: string;
  requiredTier?: PlanTier | string;
  currentTier?: PlanTier;
  userRole?: string;
  modelId?: string;
  retryAfterSeconds?: number;
  resolvedPlanTier?: PlanTier;
}

export interface EntitlementVerifyParams {
  userId: string | null;
  planTier?: PlanTier;
  modelId: string;
  apiKeyId?: string;
}

export class EntitlementService {
  /**
   * Build a standardized JSON error structure for unauthorized or blocked requests.
   */
  public static formatErrorResponse(result: EntitlementCheckResult): StandardizedErrorPayload {
    return {
      error: {
        code: result.code || 'UNAUTHORIZED',
        message: result.message || 'Access denied.',
        status: result.httpStatus,
        details: {
          modelId: result.modelId,
          currentTier: result.currentTier,
          requiredTier: result.requiredTier,
          userRole: result.userRole,
          retryAfterSeconds: result.retryAfterSeconds,
        },
      },
    };
  }

  /**
   * Resolve and verify the active subscription tier for a user, taking role and period into account.
   */
  public static verifyUserSubscription(user: User): {
    active: boolean;
    planTier: PlanTier;
    subscription: Subscription;
    reason?: string;
  } {
    const sub = db.getSubscriptionByUserId(user.id);
    const now = Date.now();
    const periodEnd = new Date(sub.current_period_end).getTime();

    // Admin / superadmin roles maintain full platform access when account is active
    if (user.role === 'admin' || user.role === 'superadmin') {
      return {
        active: true,
        planTier: sub.plan_tier === 'free' ? 'ultra' : sub.plan_tier,
        subscription: sub,
      };
    }

    const isStatusValid = sub.status === 'active' || sub.status === 'trialing';
    const isPeriodValid = !Number.isNaN(periodEnd) ? periodEnd > now : true;

    if (!isStatusValid || !isPeriodValid) {
      return {
        active: false,
        planTier: 'free',
        subscription: sub,
        reason: !isStatusValid
          ? `Subscription status is '${sub.status}'.`
          : 'Subscription billing period has expired.',
      };
    }

    return {
      active: true,
      planTier: sub.plan_tier,
      subscription: sub,
    };
  }

  /**
   * Resolve effective user plan tier for model discovery and execution.
   */
  public static getUserPlan(userId: string): PlanTier {
    const user = db.getUserById(userId);
    if (!user || user.status !== 'active') {
      return 'free';
    }
    const verification = this.verifyUserSubscription(user);
    return verification.planTier;
  }

  /**
   * Full centralized authorization check:
   * 1. Verifies user identity, account status, and role
   * 2. Verifies active subscription & billing period
   * 3. Verifies API key validity, expiration, and allowed_models permissions (if called via API key)
   * 4. Verifies model registry availability & plan entitlement gate
   * 5. Enforces per-minute rate limits and daily request quotas
   */
  public static checkAccess(
    userIdOrParams: string | null | EntitlementVerifyParams,
    legacyPlanTier?: PlanTier,
    legacyModelId?: string,
    legacyIsApiKeyCall = false
  ): EntitlementCheckResult {
    const params: EntitlementVerifyParams =
      typeof userIdOrParams === 'object' && userIdOrParams !== null
        ? userIdOrParams
        : {
            userId: userIdOrParams,
            planTier: legacyPlanTier,
            modelId: legacyModelId || '',
            apiKeyId: legacyIsApiKeyCall ? 'legacy-key' : undefined,
          };

    const { userId, modelId, apiKeyId } = params;

    // 1. Verify User Account & Role
    let user: User | undefined;
    if (!userId) {
      return {
        allowed: false,
        httpStatus: 401,
        code: 'UNAUTHORIZED',
        message: 'Authentication required to access KLYRO AI models.',
        modelId,
      };
    }

    user = db.getUserById(userId);
    if (!user) {
      return {
        allowed: false,
        httpStatus: 401,
        code: 'UNAUTHORIZED',
        message: 'Authenticated user account not found.',
        modelId,
      };
    }

    if (user.status !== 'active') {
      return {
        allowed: false,
        httpStatus: 403,
        code: 'ACCOUNT_SUSPENDED',
        message: `Account status is '${user.status}'. Contact an administrator to restore access.`,
        userRole: user.role,
        modelId,
      };
    }

    // 2. Verify Model Exists & Is Active
    const model = db.getModelById(modelId);
    if (!model) {
      return {
        allowed: false,
        httpStatus: 404,
        code: 'MODEL_NOT_FOUND',
        message: `Model '${modelId}' does not exist in the KLYRO model registry.`,
        userRole: user.role,
        modelId,
      };
    }

    if (!model.is_active) {
      return {
        allowed: false,
        httpStatus: 503,
        code: 'MODEL_DISABLED',
        message: `Model '${model.display_name}' is currently offline or undergoing maintenance.`,
        userRole: user.role,
        modelId,
      };
    }

    // 3. Verify Active Subscription Status
    const subVerification = this.verifyUserSubscription(user);
    let effectivePlanTier: PlanTier = subVerification.planTier;

    // If user is on a paid model and subscription is inactive (past_due/canceled/expired)
    if (!subVerification.active && model.access_tier !== 'free') {
      return {
        allowed: false,
        httpStatus: 403,
        code: 'SUBSCRIPTION_INACTIVE',
        message: `${subVerification.reason || 'Active subscription required.'} Please renew your subscription to access ${model.display_name}.`,
        requiredTier: model.access_tier,
        currentTier: 'free',
        userRole: user.role,
        modelId,
      };
    }

    // 4. Verify API Key Permissions (when invoked with a Developer API key)
    let apiKeyRecord: ApiKey | undefined;
    if (apiKeyId && apiKeyId !== 'legacy-key') {
      apiKeyRecord = db.getApiKeyById(apiKeyId, user.id);
      if (!apiKeyRecord || apiKeyRecord.status !== 'active') {
        return {
          allowed: false,
          httpStatus: 401,
          code: 'API_KEY_INVALID',
          message: `API key is ${apiKeyRecord?.status || 'invalid'} and cannot authorize model requests.`,
          userRole: user.role,
          modelId,
        };
      }

      if (apiKeyRecord.expires_at && new Date(apiKeyRecord.expires_at).getTime() < Date.now()) {
        db.updateApiKey(apiKeyRecord.id, { status: 'expired' });
        return {
          allowed: false,
          httpStatus: 401,
          code: 'API_KEY_INVALID',
          message: 'API key has expired. Rotate or generate a new key.',
          userRole: user.role,
          modelId,
        };
      }

      // Enforce allowed_models scope restriction on the API key
      const allowedModels = apiKeyRecord.allowed_models || ['*'];
      if (!allowedModels.includes('*') && !allowedModels.includes(modelId)) {
        return {
          allowed: false,
          httpStatus: 403,
          code: 'API_KEY_MODEL_FORBIDDEN',
          message: `API key '${apiKeyRecord.key_name}' is not authorized to invoke '${model.display_name}'. Allowed models: ${allowedModels.join(', ')}.`,
          currentTier: effectivePlanTier,
          userRole: user.role,
          modelId,
        };
      }

      // Cap effective tier to the lower of user's current active subscription tier and key's access tier
      const tierRank: Record<PlanTier, number> = { free: 0, pro: 1, ultra: 2 };
      if (tierRank[apiKeyRecord.access_tier] < tierRank[effectivePlanTier]) {
        effectivePlanTier = apiKeyRecord.access_tier;
      }
    } else if (params.planTier) {
      // Never allow caller-provided tier to exceed verified server-side subscription tier
      const tierRank: Record<PlanTier, number> = { free: 0, pro: 1, ultra: 2 };
      if (tierRank[params.planTier] < tierRank[effectivePlanTier]) {
        effectivePlanTier = params.planTier;
      }
    }

    // 5. Lookup Model Entitlement Matrix for Verified Plan Tier
    const entitlement = db.getEntitlement(effectivePlanTier, modelId);
    if (!entitlement || !entitlement.is_allowed) {
      const requiredPlan = model.access_tier === 'ultra' ? 'KLYRO Ultra' : 'KLYRO Pro or Ultra';
      return {
        allowed: false,
        httpStatus: 403,
        code: 'PREMIUM_ACCESS_REQUIRED',
        message: `This model (${model.display_name}) requires a premium subscription (${requiredPlan}).`,
        requiredTier: model.access_tier,
        currentTier: effectivePlanTier,
        userRole: user.role,
        modelId,
      };
    }

    // 6. Rate Limit Verification (per-minute sliding window)
    const rateScope = apiKeyRecord ? `key:${apiKeyRecord.id}` : `user:${user.id}`;
    const rateLimitKey = `${rateScope}:${modelId}:minute`;
    const now = Date.now();
    const timestamps = (rateLimitMap.get(rateLimitKey) || []).filter((ts) => now - ts < 60000);

    const minuteLimit = apiKeyRecord
      ? Math.min(
          apiKeyRecord.rate_limit_per_minute,
          entitlement.minute_rate_limit > 0 ? entitlement.minute_rate_limit : apiKeyRecord.rate_limit_per_minute
        )
      : entitlement.minute_rate_limit;

    if (minuteLimit > 0 && timestamps.length >= minuteLimit) {
      const oldest = timestamps[0];
      const retryAfter = Math.ceil((60000 - (now - oldest)) / 1000);
      return {
        allowed: false,
        httpStatus: 429,
        code: 'RATE_LIMIT_EXCEEDED',
        message: `Rate limit exceeded for ${model.display_name}. Maximum ${minuteLimit} requests per minute on your ${effectivePlanTier.toUpperCase()} tier.`,
        currentTier: effectivePlanTier,
        userRole: user.role,
        modelId,
        retryAfterSeconds: Math.max(1, retryAfter),
      };
    }

    // 7. Daily Quota Verification
    const dailyLimit =
      apiKeyRecord && apiKeyRecord.daily_request_limit > 0 && entitlement.daily_request_limit > 0
        ? Math.min(apiKeyRecord.daily_request_limit, entitlement.daily_request_limit)
        : apiKeyRecord && apiKeyRecord.daily_request_limit > 0
        ? apiKeyRecord.daily_request_limit
        : entitlement.daily_request_limit;

    if (dailyLimit > 0) {
      const today = new Date().toISOString().split('T')[0];
      const userUsageToday = db
        .getUsageRecords(user.id)
        .filter((u) => u.period_date === today && u.model_id === modelId)
        .reduce((sum, r) => sum + r.total_requests, 0);

      if (userUsageToday >= dailyLimit) {
        return {
          allowed: false,
          httpStatus: 429,
          code: 'DAILY_QUOTA_EXCEEDED',
          message: `Daily quota of ${dailyLimit} requests reached for ${model.display_name} on your ${effectivePlanTier.toUpperCase()} tier. Upgrade for higher limits.`,
          requiredTier: effectivePlanTier === 'free' ? 'pro' : 'ultra',
          currentTier: effectivePlanTier,
          userRole: user.role,
          modelId,
        };
      }
    }

    // Record request timestamp
    timestamps.push(now);
    rateLimitMap.set(rateLimitKey, timestamps);

    return {
      allowed: true,
      httpStatus: 200,
      currentTier: effectivePlanTier,
      resolvedPlanTier: effectivePlanTier,
      userRole: user.role,
      modelId,
    };
  }
}
