import { AIUsage } from '../../models/AIUsage.js';
import { env } from '../../config/env.js';

export async function checkUserDailyAILimit(userId) {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const count = await AIUsage.countDocuments({
    userId,
    createdAt: { $gte: startOfDay },
    status: { $in: ['success', 'fallback_success'] },
  });

  const limit = env.ai.dailyLimitPerUser;
  if (count >= limit) {
    const err = new Error(
      `Daily AI usage limit (${limit} requests/day) reached. Deterministic features remain fully available.`
    );
    err.statusCode = 429;
    err.code = 'AI_DAILY_LIMIT_EXCEEDED';
    throw err;
  }

  return { usedToday: count, limit };
}

export async function recordAIUsage(entry) {
  try {
    await AIUsage.create(entry);
  } catch {
    // Non-fatal logging error
  }
}
