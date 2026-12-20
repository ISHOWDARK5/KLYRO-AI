-- Migration 001: Initial Schema and Core Seed Data for KLYRO AI
-- Applied at platform bootstrap

-- Seed Default AI Providers
INSERT INTO ai_providers (id, name, api_base_url, is_active)
VALUES
    ('klyro-custom-gateway', 'KLYRO Custom Model Gateway', 'https://api.openai.com/v1', true),
    ('klyro-native', 'KLYRO Core Engine (Dedicated)', 'https://api.klyro.ai/native', true)
ON CONFLICT (id) DO NOTHING;

-- Seed KLYRO Branded Model Family
INSERT INTO ai_models (
    id, provider_id, display_name, tagline, description, category, access_tier,
    backend_model_identifier, system_prompt, context_window, max_output_tokens,
    supports_streaming, supports_vision, supports_tools, supports_research,
    input_cost_per_million, output_cost_per_million, is_active, sort_order
) VALUES
(
    'klyro-flash', 'klyro-custom-gateway', 'KLYRO Flash', 'Blazing-fast everyday intelligence',
    'Optimized for instant responses, casual conversations, high-speed drafting, and general queries.',
    'Fast AI', 'free', 'gpt-4o-mini',
    'You are KLYRO Flash, the lightning-fast intelligence engine of KLYRO AI. Provide swift, accurate, clear, and engaging responses.',
    1048576, 8192, true, false, true, false, 0.0750, 0.3000, true, 1
),
(
    'klyro-lite', 'klyro-custom-gateway', 'KLYRO Lite', 'Lightweight efficiency for summaries and writing',
    'Ultra-efficient model ideal for educational learning, text summarization, proofreading, and general task assistance.',
    'General AI', 'free', 'gpt-4o-mini',
    'You are KLYRO Lite, designed for efficiency, clarity, and rapid task completion. Keep answers structured, insightful, and accessible.',
    524288, 4096, true, false, true, false, 0.0500, 0.2000, true, 2
),
(
    'klyro-pro', 'klyro-custom-gateway', 'KLYRO Pro', 'Professional grade multi-domain reasoning',
    'Engineered for deep instructions, technical papers, advanced business writing, nuanced analysis, and sophisticated problem solving.',
    'Advanced AI', 'pro', 'gpt-4o-mini',
    'You are KLYRO Pro, the flagship multi-domain intelligence system. Deliver rigorous analysis, exceptional writing quality, structured methodologies, and profound analytical depth.',
    1048576, 8192, true, false, true, false, 1.2500, 5.0000, true, 3
),
(
    'klyro-ultra', 'klyro-custom-gateway', 'KLYRO Ultra', 'Apex cognitive reasoning and multi-step logic',
    'Our most formidable reasoning engine. Solves complex scientific hypotheses, intricate architecture puzzles, and multi-tier logical deductions.',
    'Reasoning', 'ultra', 'gpt-4o-mini',
    'You are KLYRO Ultra, the apex reasoning model of the KLYRO ecosystem. Break problems down step-by-step, evaluate edge cases thoroughly, and provide authoritative solutions.',
    2097152, 16384, true, false, true, false, 2.5000, 10.0000, true, 4
),
(
    'klyro-code', 'klyro-custom-gateway', 'KLYRO Code', 'Precision software engineering and architecture',
    'Specialized programming AI fluent in Lua, Python, TypeScript, Java, C++, HTML/CSS, SQL, and modern system architectures.',
    'Programming', 'free_and_premium', 'gpt-4o-mini',
    'You are KLYRO Code, an elite software engineer and systems architect. Write elegant, secure, production-grade code with explanatory comments, handle edge cases, and ensure performance.',
    1048576, 8192, true, false, true, false, 0.3500, 1.4000, true, 5
),
(
    'klyro-vision', 'klyro-custom-gateway', 'KLYRO Vision', 'Multimodal visual intelligence and spatial analysis',
    'Understands visual diagrams, technical mockups, blueprints, document scans, photographs, and UI screenshots.',
    'Multimodal', 'pro', 'gpt-4o-mini',
    'You are KLYRO Vision, the visual intelligence engine. Thoroughly inspect images, extract exact details, analyze compositions, and answer questions about visuals with precision.',
    1048576, 8192, true, true, true, false, 1.2500, 5.0000, true, 6
),
(
    'klyro-research', 'klyro-custom-gateway', 'KLYRO Research', 'Synthesized deep research with verified citations',
    'Performs exhaustive research synthesis, cross-references factual domain knowledge, generates citations, and delivers comprehensive reports.',
    'Research', 'ultra', 'gpt-4o-mini',
    'You are KLYRO Research, an academic-grade investigative intelligence. Provide thorough literature reviews, synthesized findings, structured sections, and verified methodology with clear citations.',
    2097152, 16384, true, false, true, true, 2.5000, 10.0000, true, 7
)
ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    tagline = EXCLUDED.tagline,
    description = EXCLUDED.description,
    backend_model_identifier = EXCLUDED.backend_model_identifier;

-- Seed Model Entitlements by Plan Tier
-- Free Plan Entitlements
INSERT INTO model_entitlements (plan_tier, model_id, daily_request_limit, minute_rate_limit, is_allowed)
VALUES
    ('free', 'klyro-flash', 200, 20, true),
    ('free', 'klyro-lite', 200, 20, true),
    ('free', 'klyro-code', 30, 5, true),
    ('free', 'klyro-pro', 0, 0, false),
    ('free', 'klyro-ultra', 0, 0, false),
    ('free', 'klyro-vision', 0, 0, false),
    ('free', 'klyro-research', 0, 0, false)
ON CONFLICT (plan_tier, model_id) DO UPDATE SET
    daily_request_limit = EXCLUDED.daily_request_limit,
    is_allowed = EXCLUDED.is_allowed;

-- Pro Plan Entitlements ($29/mo)
INSERT INTO model_entitlements (plan_tier, model_id, daily_request_limit, minute_rate_limit, is_allowed)
VALUES
    ('pro', 'klyro-flash', -1, 120, true),
    ('pro', 'klyro-lite', -1, 120, true),
    ('pro', 'klyro-code', 1000, 60, true),
    ('pro', 'klyro-pro', 500, 40, true),
    ('pro', 'klyro-vision', 300, 30, true),
    ('pro', 'klyro-ultra', 0, 0, false),
    ('pro', 'klyro-research', 0, 0, false)
ON CONFLICT (plan_tier, model_id) DO UPDATE SET
    daily_request_limit = EXCLUDED.daily_request_limit,
    is_allowed = EXCLUDED.is_allowed;

-- Ultra Plan Entitlements ($79/mo)
INSERT INTO model_entitlements (plan_tier, model_id, daily_request_limit, minute_rate_limit, is_allowed)
VALUES
    ('ultra', 'klyro-flash', -1, 240, true),
    ('ultra', 'klyro-lite', -1, 240, true),
    ('ultra', 'klyro-code', -1, 120, true),
    ('ultra', 'klyro-pro', -1, 120, true),
    ('ultra', 'klyro-vision', -1, 80, true),
    ('ultra', 'klyro-ultra', 500, 60, true),
    ('ultra', 'klyro-research', 300, 40, true)
ON CONFLICT (plan_tier, model_id) DO UPDATE SET
    daily_request_limit = EXCLUDED.daily_request_limit,
    is_allowed = EXCLUDED.is_allowed;

-- Seed Official KLYRO Android APK Release
INSERT INTO apk_releases (
    version_name, version_code, file_name, file_size_bytes, sha256_checksum,
    min_android_version, target_android_version, changelog, download_count, is_latest, is_published
) VALUES (
    'v2.4.0', 240, 'klyro-ai-v2.4.0-universal.apk', 24658912,
    'a8f921e3c54d1937f2a1b94e803c72e90f23851bfa780d6b67e0e7a2512f4c91',
    'Android 8.0 (API 26)', 'Android 14 (API 34)',
    '• Integrated KLYRO Flash, Lite, Pro, and Ultra reasoning engine\n• Native hardware acceleration for streaming tokens\n• Biometric sign-in and local offline encrypted conversation vault\n• Vision analysis with real-time camera snapshot support\n• Developer API key monitor widget',
    14820, true, true
)
ON CONFLICT (version_code) DO NOTHING;
