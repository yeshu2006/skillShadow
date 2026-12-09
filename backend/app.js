import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { getStorageMode } from './config/db.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import candidateRoutes from './routes/candidateRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import assessmentRoutes from './routes/assessmentRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import recruiterRoutes from './routes/recruiterRoutes.js';
import credentialRoutes from './routes/credentialRoutes.js';
import githubRoutes from './routes/githubRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());

  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS policy rejected this origin.'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'skillshadow-api',
      storage: getStorageMode(),
      aiConfigured: {
        primaryProvider: env.ai.primaryProvider,
        geminiConfigured: Boolean(env.ai.geminiApiKey),
        openRouterConfigured: Boolean(env.ai.openRouterApiKey),
        fallbackEnabled: env.ai.enableFallback,
      },
      judge0Configured: Boolean(env.judge0.apiUrl),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/candidates', candidateRoutes);
  app.use('/api/learning', learningRoutes);
  app.use('/api/assessments', assessmentRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/recruiters', recruiterRoutes);
  app.use('/api/credentials', credentialRoutes);
  app.use('/api/github', githubRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
