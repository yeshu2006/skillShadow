import { body } from 'express-validator';

export const updateRecruiterProfileValidator = [
  body('recruiterName').optional().trim().isLength({ min: 2, max: 100 }),
  body('companyName').optional().trim().isLength({ min: 2, max: 120 }),
  body('professionalEmail').optional().trim().isEmail().normalizeEmail(),
  body('companySize').optional().isIn(['1-10', '11-50', '51-200', '201-1000', '1000+']),
];

export const jobValidator = [
  body('title').trim().isLength({ min: 3, max: 140 }).withMessage('Job title must be 3-140 chars.'),
  body('description').trim().isLength({ min: 20, max: 5000 }).withMessage('Job description must be at least 20 chars.'),
  body('requiredCompetencies')
    .isArray({ min: 1 })
    .withMessage('At least one required competency must be defined.'),
  body('status').optional().isIn(['draft', 'published', 'archived']),
];

export const recruiterAssessmentValidator = [
  body('title').trim().isLength({ min: 3, max: 140 }).withMessage('Assessment title is required.'),
  body('description').trim().isLength({ min: 15, max: 4000 }).withMessage('Description must be at least 15 chars.'),
  body('competencyName').trim().notEmpty().withMessage('Expected primary skill/competency is required.'),
  body('requirements').isArray({ min: 1 }).withMessage('At least one requirement is required.'),
  body('passingScore').optional().isInt({ min: 1, max: 100 }),
  body('timeLimitMinutes').optional().isInt({ min: 10, max: 360 }),
];

export const applicationStatusValidator = [
  body('status')
    .isIn([
      'applied',
      'assessment_invited',
      'assessment_completed',
      'shortlisted',
      'interview_scheduled',
      'selected',
      'rejected',
      'withdrawn',
    ])
    .withMessage('Invalid application status.'),
  body('note').optional().trim().isLength({ max: 1000 }),
];

export const compareCandidatesValidator = [
  body('candidateIds')
    .isArray({ min: 2, max: 3 })
    .withMessage('Select 2 or 3 candidates to compare.'),
  body('jobId').optional().isMongoId(),
];
