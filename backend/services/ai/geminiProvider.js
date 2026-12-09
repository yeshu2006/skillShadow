import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';

export function createGeminiProvider() {
  return {
    name: 'gemini',
    isConfigured() {
      return Boolean(env.ai.geminiApiKey);
    },
    async generateJSON({ system, user, maxOutputTokens, timeoutMs }) {
      if (!env.ai.geminiApiKey) {
        const err = new Error('GEMINI_API_KEY is not configured.');
        err.statusCode = 503;
        err.code = 'PROVIDER_NOT_CONFIGURED';
        throw err;
      }

      const ai = new GoogleGenAI({ apiKey: env.ai.geminiApiKey });
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const responsePromise = ai.models.generateContent({
          model: env.ai.geminiModel,
          contents: user,
          config: {
            systemInstruction: system,
            maxOutputTokens,
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        });

        const timeoutPromise = new Promise((_, reject) => {
          controller.signal.addEventListener('abort', () => {
            const tErr = new Error(`Gemini request timed out after ${timeoutMs}ms`);
            tErr.statusCode = 504;
            tErr.code = 'AI_TIMEOUT';
            reject(tErr);
          });
        });

        const response = await Promise.race([responsePromise, timeoutPromise]);
        const text = response?.text || '';
        return {
          provider: 'gemini',
          model: env.ai.geminiModel,
          text,
        };
      } catch (err) {
        const msg = err?.message || 'Gemini provider error';
        const status = err?.status || err?.statusCode || 502;
        const wrapped = new Error(msg);
        wrapped.statusCode = /429|quota|rate/i.test(msg) ? 429 : status;
        wrapped.code = /429|quota|rate/i.test(msg) ? 'QUOTA_EXHAUSTED' : err?.code || 'GEMINI_ERROR';
        wrapped.retryable = true;
        throw wrapped;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
