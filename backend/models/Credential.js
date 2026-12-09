import mongoose from 'mongoose';

const credentialSchema = new mongoose.Schema(
  {
    credentialId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    candidateName: { type: String, required: true },
    targetRole: { type: String, required: true },
    competenciesDemonstrated: [{ type: String, required: true }],
    assessmentDate: { type: Date, default: Date.now },
    assessmentMethodology: { type: String, required: true },
    relevantAssessments: [
      {
        assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment' },
        assignmentTitle: String,
        score: Number,
        passed: Boolean,
        testsPassed: Number,
        testsTotal: Number,
        evaluatedAt: Date,
      },
    ],
    skillEvidenceIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SkillEvidence' }],
    verificationUrl: { type: String, required: true },
    issuerNotice: {
      type: String,
      default:
        'Issued by SkillShadow based on platform practical assessments and verifiable code submissions. This is a SkillShadow-issued platform credential, not a government-accredited qualification or universally recognized certification.',
    },
    revoked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Credential = mongoose.model('Credential', credentialSchema);
