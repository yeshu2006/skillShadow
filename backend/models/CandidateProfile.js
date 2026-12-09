import mongoose from 'mongoose';

const skillEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    source: {
      type: String,
      enum: ['resume', 'manual', 'learning-module', 'verified-assessment'],
      default: 'manual',
    },
    verifiedScore: { type: Number, default: null },
    lastUpdatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    technologies: [{ type: String, trim: true }],
    repoUrl: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    highlights: [{ type: String }],
  },
  { _id: true }
);

const candidateProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    fullName: { type: String, trim: true, default: '' },
    headline: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    targetRole: {
      type: String,
      enum: [
        'Junior MERN Stack Developer',
        'Frontend Developer',
        'Backend Developer',
        'Full-Stack Developer',
      ],
      default: 'Junior MERN Stack Developer',
      index: true,
    },
    careerGoal: { type: String, trim: true, default: '' },
    experienceLevel: {
      type: String,
      enum: ['Student / Fresher', '0-1 Years', '1-2 Years', '2+ Years'],
      default: 'Student / Fresher',
    },
    learningPace: {
      type: String,
      enum: ['Relaxed (5 hrs/week)', 'Standard (10 hrs/week)', 'Intensive (20 hrs/week)'],
      default: 'Standard (10 hrs/week)',
    },
    githubUsername: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    portfolioUrl: { type: String, trim: true, default: '' },
    education: [
      {
        institution: { type: String, trim: true },
        degree: { type: String, trim: true },
        field: { type: String, trim: true },
        year: { type: String, trim: true },
      },
    ],
    experience: [
      {
        company: { type: String, trim: true },
        title: { type: String, trim: true },
        duration: { type: String, trim: true },
        summary: { type: String, trim: true },
      },
    ],
    projects: [projectSchema],
    certifications: [{ type: String, trim: true }],
    achievements: [{ type: String, trim: true }],

    // Strict separation between claimed, practiced, and demonstrated skills
    claimedSkills: [skillEntrySchema],
    practicedSkills: [skillEntrySchema],
    demonstratedSkills: [skillEntrySchema],

    resumeMeta: {
      fileName: { type: String, default: '' },
      fileType: { type: String, default: '' },
      fileSize: { type: Number, default: 0 },
      extractedTextPreview: { type: String, default: '' },
      rawTextLength: { type: Number, default: 0 },
      extractionMethod: { type: String, default: '' },
      aiAnalyzed: { type: Boolean, default: false },
      uploadedAt: { type: Date },
      verifiedByCandidate: { type: Boolean, default: false },
    },

    // Privacy & AI consent controls
    aiConsentGiven: { type: Boolean, default: false },
    aiConsentAt: { type: Date },
    recruiterVisibility: { type: Boolean, default: false, index: true },
    shareSubmissionsWithRecruiters: { type: Boolean, default: false },
    profileCompletion: { type: Number, default: 0, min: 0, max: 100 },

    latestSkillGapReport: {
      targetRole: { type: String },
      readinessPercent: { type: Number },
      existingClaimedSkills: [{ type: String }],
      demonstratedSkills: [{ type: String }],
      missingCompetencies: [
        {
          competencyName: String,
          requiredLevel: String,
          reason: String,
        },
      ],
      skillsRequiringImprovement: [
        {
          competencyName: String,
          currentStatus: String,
          requiredLevel: String,
          gapNote: String,
        },
      ],
      suggestedNextSteps: [{ type: String }],
      aiExplanation: { type: String, default: '' },
      generatedAt: { type: Date },
    },
  },
  { timestamps: true }
);

export const CandidateProfile = mongoose.model('CandidateProfile', candidateProfileSchema);
