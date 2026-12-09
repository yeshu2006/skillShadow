import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:
    Number(process.env.API_RATE_LIMIT_MAX) ||
    (process.env.NODE_ENV === 'production' ? 600 : 2000),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests from this client. Please try again later.',
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts. Please wait before trying again.',
  },
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.AI_RATE_LIMIT_PER_MIN) || 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'AI request rate limit reached. Please pause briefly before sending another AI request.',
  },
});
