import mongoose from 'mongoose';

const recruiterProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    recruiterName: { type: String, required: true, trim: true },
    professionalEmail: { type: String, required: true, trim: true, lowercase: true },
    companyName: { type: String, required: true, trim: true },
    companyWebsite: { type: String, trim: true, default: '' },
    companySize: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-1000', '1000+'],
      default: '11-50',
    },
    industry: { type: String, trim: true, default: 'Software & Technology' },
    companyDescription: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    roleTitle: { type: String, trim: true, default: 'Technical Recruiter' },
  },
  { timestamps: true }
);

export const RecruiterProfile = mongoose.model('RecruiterProfile', recruiterProfileSchema);
