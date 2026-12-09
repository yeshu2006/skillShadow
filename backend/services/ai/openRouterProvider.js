import axios from 'axios';
import { env } from '../../config/env.js';

export function createOpenRouterProvider() {
  return {
    name: 'openrouter',
    isConfigured() {
      return Boolean(env.ai.openRouterApiKey);
    },
    async generateJSON({ system, user, maxOutputTokens, timeoutMs }) {
      if (!env.ai.openRouterApiKey) {
        const err = new Error('OPENROUTER_API_KEY is not configured.');
        err.statusCode = 503;
        err.code = 'PROVIDER_NOT_CONFIGURED';
        throw err;
      }

      try {
        const response = await axios.post(
          'https://openrouter.ai/api/v1/chat/completions',
          {
            model: env.ai.openRouterModel,
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: user },
            ],
            max_tokens: maxOutputTokens,
            temperature: 0.2,
            response_format: { type: 'json_object' },
          },
          {
            headers: {
              Authorization: `Bearer ${env.ai.openRouterApiKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': env.clientUrl,
              'X-Title': 'SkillShadow',
            },
            timeout: timeoutMs,
          }
        );

        const text = response.data?.choices?.[0]?.message?.content || '';
        return {
          provider: 'openrouter',
          model: response.data?.model || env.ai.openRouterModel,
          text,
        };
      } catch (err) {
        const status = err?.response?.status || err?.statusCode || 502;
        const msg = err?.response?.data?.error?.message || err?.message || 'OpenRouter provider error';
        const wrapped = new Error(msg);
        wrapped.statusCode = status === 429 ? 429 : status;
        wrapped.code = status === 429 ? 'OPENROUTER_RATE_LIMIT' : 'OPENROUTER_ERROR';
        throw wrapped;
      }
    },
  };
}
