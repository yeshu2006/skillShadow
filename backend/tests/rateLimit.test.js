import express from 'express';
import rateLimit from 'express-rate-limit';
import request from 'supertest';

describe('Rate Limiter Enforcement', () => {
  test('Returns HTTP 429 when request threshold is exceeded', async () => {
    const testApp = express();
    const strictLimiter = rateLimit({
      windowMs: 60 * 1000,
      max: 3,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Rate limit exceeded' },
    });
    testApp.use('/limited', strictLimiter, (_req, res) => res.json({ ok: true }));

    for (let i = 0; i < 3; i += 1) {
      const ok = await request(testApp).get('/limited');
      expect(ok.status).toBe(200);
    }

    const blocked = await request(testApp).get('/limited');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/Rate limit exceeded/i);
  });
});
