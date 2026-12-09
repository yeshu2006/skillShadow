import mongoose from 'mongoose';

const roadmapModuleProgressSchema = new mongoose.Schema(
  {
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LearningModule',
      required: true,
    },
    title: { type: String, required: true },
    competencyName: { type: String, required: true },
    order: { type: Number, required: true },
    priorityReason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
    },
    completedTaskIds: [{ type: String }],
    startedAt: { type: Date },
    completedAt: { type: Date },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const learningRoadmapSchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetRole: { type: String, required: true },
    experienceLevel: { type: String, default: '' },
    learningPace: { type: String, default: '' },
    generatedBy: {
      type: String,
      enum: ['deterministic', 'ai-assisted'],
      default: 'deterministic',
    },
    aiSummary: { type: String, default: '' },
    modules: [roadmapModuleProgressSchema],
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

learningRoadmapSchema.index({ candidateId: 1, targetRole: 1 });

export const LearningRoadmap = mongoose.model('LearningRoadmap', learningRoadmapSchema);
