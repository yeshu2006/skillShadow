import mongoose from 'mongoose';

const competencySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, index: true },
    category: { type: String, required: true, trim: true },
    requiredLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
    order: { type: Number, default: 1 },
    learningOutcomes: [{ type: String }],
    assessmentCriteria: [{ type: String }],
    relatedTaskTitles: [{ type: String }],
    keywords: [{ type: String }],
    isSeededDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

competencySchema.index({ role: 1, order: 1 });

export const Competency = mongoose.model('Competency', competencySchema);
