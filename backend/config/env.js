import dotenv from 'dotenv';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest ? 'test-jwt-secret-key-for-automated-suite-only' : 'dev-local-jwt-secret-change-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  ai: {
    primaryProvider: (process.env.AI_PRIMARY_PROVIDER || 'gemini').toLowerCase(),
    enableFallback: process.env.AI_ENABLE_FALLBACK !== 'false',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    openRouterApiKey: process.env.OPENROUTER_API_KEY || '',
    openRouterModel: process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
    timeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS) || 25000,
    maxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS) || 2048,
    dailyLimitPerUser: Number(process.env.AI_DAILY_LIMIT_PER_USER) || 30,
  },
  judge0: {
    apiUrl: process.env.JUDGE0_API_URL || '',
    apiKey: process.env.JUDGE0_API_KEY || '',
  },
  githubToken: process.env.GITHUB_TOKEN || '',
};

export function validateStartupEnv() {
  if (env.nodeEnv === 'production') {
    if (!env.mongodbUri) {
      throw new Error('MONGODB_URI is required in production.');
    }
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
    }
  }
}
