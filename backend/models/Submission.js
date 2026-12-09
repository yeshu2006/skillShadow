import mongoose from 'mongoose';

const testCaseResultSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    passed: { type: Boolean, required: true },
    message: { type: String, default: '' },
    durationMs: { type: Number, default: 0 },
  },
  { _id: false }
);

const submissionSchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assignment',
      required: true,
      index: true,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
    },
    code: { type: String, default: '' },
    language: { type: String, default: 'javascript' },
    writtenAnswers: [
      {
        questionId: String,
        prompt: String,
        answer: String,
      },
    ],
    executionEnvironment: {
      type: String,
      enum: ['browser-worker', 'webcontainer', 'judge0', 'not-executed'],
      default: 'not-executed',
    },
    testsExecuted: { type: Boolean, default: false },
    testResults: {
      passed: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      cases: [testCaseResultSchema],
    },
    assistanceUsed: {
      type: String,
      enum: ['none', 'learn_mode', 'hint_mode', 'review_mode'],
      default: 'none',
    },
    attemptNumber: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'evaluated'],
      default: 'draft',
    },
    submittedAt: { type: Date },
  },
  { timestamps: true }
);

submissionSchema.index({ candidateId: 1, assignmentId: 1, createdAt: -1 });

export const Submission = mongoose.model('Submission', submissionSchema);
