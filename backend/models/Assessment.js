import mongoose from 'mongoose';

const rubricScoreSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    criterion: { type: String, required: true },
    weight: { type: Number, required: true },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    basis: {
      type: String,
      enum: ['automated-tests', 'deterministic-static-check', 'written-rubric', 'human-reviewed'],
      required: true,
    },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const assessmentSchema = new mongoose.Schema(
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
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
      unique: true,
    },
    rubricBreakdown: [rubricScoreSchema],
    totalScore: { type: Number, required: true, min: 0, max: 100 },
    maxScore: { type: Number, default: 100 },
    passed: { type: Boolean, required: true },
    evaluationMethod: {
      type: String,
      enum: ['automated-plus-rubric', 'rubric-only-unexecuted', 'hybrid-ai-assisted', 'human-reviewed'],
      default: 'automated-plus-rubric',
    },
    automaticallyVerifiedSummary: { type: String, default: '' },
    rubricEvaluationSummary: { type: String, default: '' },
    aiReviewSuggestions: {
      provider: { type: String, default: '' },
      summary: { type: String, default: '' },
      strengths: [{ type: String }],
      improvements: [{ type: String }],
      generatedAt: { type: Date },
    },
    humanReviewNotes: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    evaluatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

assessmentSchema.index({ candidateId: 1, evaluatedAt: -1 });

export const Assessment = mongoose.model('Assessment', assessmentSchema);
