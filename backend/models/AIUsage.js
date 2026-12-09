import mongoose from 'mongoose';

const aiUsageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    feature: { type: String, required: true, index: true },
    provider: {
      type: String,
      enum: ['gemini', 'openrouter', 'none'],
      required: true,
    },
    model: { type: String, default: '' },
    status: {
      type: String,
      enum: ['success', 'fallback_success', 'failed', 'rate_limited'],
      required: true,
    },
    promptChars: { type: Number, default: 0 },
    responseChars: { type: Number, default: 0 },
    latencyMs: { type: Number, default: 0 },
    errorMessage: { type: String, default: '' },
  },
  { timestamps: true }
);

aiUsageSchema.index({ userId: 1, createdAt: -1 });

export const AIUsage = mongoose.model('AIUsage', aiUsageSchema);
