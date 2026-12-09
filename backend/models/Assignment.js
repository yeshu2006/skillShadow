import mongoose from 'mongoose';

const rubricCriterionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    criterion: { type: String, required: true },
    weight: { type: Number, required: true, min: 0, max: 100 },
    description: { type: String, default: '' },
  },
  { _id: false }
);

const testCaseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    weight: { type: Number, default: 1 },
  },
  { _id: false }
);

const writtenQuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    prompt: { type: String, required: true },
    expectedConcepts: [{ type: String }],
  },
  { _id: false }
);

const assignmentSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    role: { type: String, required: true, index: true },
    moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningModule' },
    competencyName: { type: String, required: true, index: true },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate',
    },
    language: { type: String, default: 'javascript' },
    estimatedMinutes: { type: Number, default: 45 },
    timeLimitMinutes: { type: Number, default: 60 },
    description: { type: String, required: true },
    requirements: [{ type: String }],
    starterCode: { type: String, default: '' },
    // Executable JS test runner code executed safely in browser Web Worker sandbox
    testSuiteCode: { type: String, default: '' },
    testCases: [testCaseSchema],
    rubric: [rubricCriterionSchema],
    writtenQuestions: [writtenQuestionSchema],
    expectedPatterns: [{ type: String }],
    passingScore: { type: Number, default: 65, min: 1, max: 100 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    isRecruiterAssessment: { type: Boolean, default: false, index: true },
    isPublished: { type: Boolean, default: true },
    isSeededDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Assignment = mongoose.model('Assignment', assignmentSchema);
