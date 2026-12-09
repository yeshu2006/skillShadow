import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String },
    url: { type: String },
    provider: { type: String },
    type: { type: String },
  },
  { _id: false }
);

const practicalTaskSchema = new mongoose.Schema(
  {
    id: { type: String },
    title: { type: String },
    description: { type: String },
  },
  { _id: false }
);

const learningModuleSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    role: { type: String, required: true, index: true },
    competencyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Competency' },
    competencyName: { type: String, required: true, index: true },
    order: { type: Number, default: 1 },
    estimatedHours: { type: Number, default: 4 },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    summary: { type: String, default: '' },
    concepts: [{ type: String }],
    learningObjectives: [{ type: String }],
    practicalTasks: [practicalTaskSchema],
    resources: [resourceSchema],
    expectedOutcomes: [{ type: String }],
    assessmentCriteria: [{ type: String }],
    isSeededDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

learningModuleSchema.index({ role: 1, order: 1 });

export const LearningModule = mongoose.model('LearningModule', learningModuleSchema);
