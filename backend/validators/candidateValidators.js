import { body } from 'express-validator';
import { SUPPORTED_ROLES } from '../services/skill/competencyFramework.js';

export const updateCandidateProfileValidator = [
  body('fullName').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be 2-100 chars.'),
  body('headline').optional().trim().isLength({ max: 180 }).withMessage('Headline max 180 chars.'),
  body('targetRole').optional().isIn(SUPPORTED_ROLES).withMessage('Unsupported target role.'),
  body('experienceLevel')
    .optional()
    .isIn(['Student / Fresher', '0-1 Years', '1-2 Years', '2+ Years'])
    .withMessage('Invalid experience level.'),
  body('learningPace')
    .optional()
    .isIn(['Relaxed (5 hrs/week)', 'Standard (10 hrs/week)', 'Intensive (20 hrs/week)'])
    .withMessage('Invalid learning pace.'),
  body('claimedSkills').optional().isArray().withMessage('claimedSkills must be an array.'),
  body('education').optional().isArray().withMessage('education must be an array.'),
  body('experience').optional().isArray().withMessage('experience must be an array.'),
  body('projects').optional().isArray().withMessage('projects must be an array.'),
  body('recruiterVisibility').optional().isBoolean().withMessage('recruiterVisibility must be boolean.'),
  body('shareSubmissionsWithRecruiters')
    .optional()
    .isBoolean()
    .withMessage('shareSubmissionsWithRecruiters must be boolean.'),
  body('aiConsentGiven').optional().isBoolean().withMessage('aiConsentGiven must be boolean.'),
];

export const skillGapValidator = [
  body('targetRole').optional().isIn(SUPPORTED_ROLES).withMessage('Unsupported target role.'),
];

export const roadmapProgressValidator = [
  body('moduleId').isMongoId().withMessage('Valid moduleId is required.'),
  body('status').optional().isIn(['not_started', 'in_progress', 'completed']).withMessage('Invalid status.'),
  body('completedTaskIds').optional().isArray().withMessage('completedTaskIds must be an array.'),
];
