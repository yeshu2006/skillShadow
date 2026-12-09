import { env } from '../../config/env.js';
import { createGeminiProvider } from './geminiProvider.js';
import { createOpenRouterProvider } from './openRouterProvider.js';
import { AI_SCHEMAS, parseJsonSafe } from './schemas.js';
import { checkUserDailyAILimit, recordAIUsage } from './usageLimiter.js';

let customProviders = null;

/**
 * Allows automated tests to inject mock/simulated Gemini and OpenRouter providers
 * to test quota exhaustion, fallback, and total provider outage cleanly.
 */
export function setAIProvidersForTesting(providers) {
  customProviders = providers;
}

export function resetAIProviders() {
  customProviders = null;
}

function getOrderedProviders() {
  const gemini = customProviders?.gemini || createGeminiProvider();
  const openrouter = customProviders?.openrouter || createOpenRouterProvider();

  if (env.ai.primaryProvider === 'openrouter') {
    return env.ai.enableFallback ? [openrouter, gemini] : [openrouter];
  }
  return env.ai.enableFallback ? [gemini, openrouter] : [gemini];
}

async function callWithRepairAndValidation(provider, prompt, schemaKey, options) {
  const validator = AI_SCHEMAS[schemaKey];
  const rawResult = await provider.generateJSON({
    ...prompt,
    maxOutputTokens: options.maxOutputTokens,
    timeoutMs: options.timeoutMs,
  });

  let parsed = parseJsonSafe(rawResult.text);
  if (parsed && (!validator || validator(parsed))) {
    return { data: parsed, provider: rawResult.provider, model: rawResult.model, textLength: rawResult.text.length };
  }

  // Attempt one limited JSON repair retry
  const repairPrompt = {
    system: prompt.system,
    user: `${prompt.user}\n\nYour previous response was not valid JSON matching the required schema. Output ONLY valid JSON with no markdown or extra commentary.`,
  };

  const retryResult = await provider.generateJSON({
    ...repairPrompt,
    maxOutputTokens: options.maxOutputTokens,
    timeoutMs: options.timeoutMs,
  });

  parsed = parseJsonSafe(retryResult.text);
  if (parsed && (!validator || validator(parsed))) {
    return {
      data: parsed,
      provider: retryResult.provider,
      model: retryResult.model,
      textLength: retryResult.text.length,
    };
  }

  const invalidErr = new Error(`AI provider (${provider.name}) returned invalid structured JSON after repair retry.`);
  invalidErr.statusCode = 502;
  invalidErr.code = 'INVALID_AI_JSON';
  throw invalidErr;
}

export async function executeStructuredAIRequest({ userId, feature, schemaKey, prompt }) {
  await checkUserDailyAILimit(userId);

  const providers = getOrderedProviders();
  const configuredProviders = providers.filter((p) => p.isConfigured());

  if (configuredProviders.length === 0) {
    await recordAIUsage({
      userId,
      feature,
      provider: 'none',
      status: 'failed',
      promptChars: (prompt.system?.length || 0) + (prompt.user?.length || 0),
      errorMessage: 'No AI provider API keys are configured on the server.',
    });
    const err = new Error(
      'AI service is not configured. Add GEMINI_API_KEY (or OPENROUTER_API_KEY) to backend/.env. Deterministic features remain fully operational.'
    );
    err.statusCode = 503;
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const options = {
    maxOutputTokens: env.ai.maxOutputTokens,
    timeoutMs: env.ai.timeoutMs,
  };

  const errors = [];
  for (let i = 0; i < configuredProviders.length; i += 1) {
    const provider = configuredProviders[i];
    const started = Date.now();
    try {
      const result = await callWithRepairAndValidation(provider, prompt, schemaKey, options);
      const isFallback = i > 0;
      await recordAIUsage({
        userId,
        feature,
        provider: result.provider,
        model: result.model,
        status: isFallback ? 'fallback_success' : 'success',
        promptChars: (prompt.system?.length || 0) + (prompt.user?.length || 0),
        responseChars: result.textLength,
        latencyMs: Date.now() - started,
      });

      return {
        data: result.data,
        meta: {
          provider: result.provider,
          model: result.model,
          usedFallback: isFallback,
          fallbackReason: isFallback ? errors.map((e) => e.message).join('; ') : null,
        },
      };
    } catch (err) {
      errors.push(err);
      await recordAIUsage({
        userId,
        feature,
        provider: provider.name,
        status: 'failed',
        promptChars: (prompt.system?.length || 0) + (prompt.user?.length || 0),
        latencyMs: Date.now() - started,
        errorMessage: err.message,
      });
    }
  }

  const lastError = errors[errors.length - 1];
  const finalErr = new Error(
    `All configured AI providers failed (${errors.map((e) => `${e.code || 'ERROR'}: ${e.message}`).join(' | ')}). No fabricated output was generated.`
  );
  finalErr.statusCode = lastError?.statusCode === 429 ? 429 : 503;
  finalErr.code = 'ALL_AI_PROVIDERS_FAILED';
  throw finalErr;
}
