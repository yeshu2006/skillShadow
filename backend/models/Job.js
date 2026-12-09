import mongoose from 'mongoose';

const jobCompetencySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    requiredLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    targetRole: { type: String, default: 'Junior MERN Stack Developer' },
    description: { type: String, required: true },
    location: { type: String, default: 'Remote / Hybrid' },
    employmentType: {
      type: String,
      enum: ['Full-time', 'Internship', 'Contract', 'Part-time'],
      default: 'Full-time',
    },
    experienceLevel: { type: String, default: '0-1 Years' },
    requiredCompetencies: [jobCompetencySchema],
    preferredCompetencies: [jobCompetencySchema],
    assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment' },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    isSeededDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Job = mongoose.model('Job', jobSchema);
