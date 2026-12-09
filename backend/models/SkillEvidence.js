import mongoose from 'mongoose';

const skillEvidenceSchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    skillName: { type: String, required: true, trim: true, index: true },
    competencyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Competency' },
    learningModuleId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningModule' },
    assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true },
    assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment', required: true },
    projectTitle: { type: String, default: '' },
    testResultsSummary: {
      passed: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      executed: { type: Boolean, default: false },
    },
    score: { type: Number, required: true },
    maxScore: { type: Number, default: 100 },
    assessmentDate: { type: Date, default: Date.now },
    assessmentMethod: { type: String, required: true },
    assistanceLevel: { type: String, default: 'none' },
    evidenceReference: { type: String, required: true },
    verificationStatus: {
      type: String,
      enum: ['verified', 'partial', 'unverified'],
      default: 'verified',
    },
  },
  { timestamps: true }
);

skillEvidenceSchema.index({ candidateId: 1, skillName: 1 });

export const SkillEvidence = mongoose.model('SkillEvidence', skillEvidenceSchema);
