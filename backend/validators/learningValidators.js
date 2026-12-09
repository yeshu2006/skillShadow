import { body } from 'express-validator';

export const submissionValidator = [
  body('assignmentId').isMongoId().withMessage('Valid assignmentId is required.'),
  body('code').isString().isLength({ min: 1, max: 50000 }).withMessage('Code must be non-empty (max 50KB).'),
  body('language').optional().isIn(['javascript']).withMessage('Only JavaScript is supported currently.'),
  body('status').optional().isIn(['draft', 'submitted']).withMessage('Status must be draft or submitted.'),
  body('testsExecuted').optional().isBoolean(),
  body('executionEnvironment')
    .optional()
    .isIn(['browser-worker', 'webcontainer', 'judge0', 'not-executed']),
  body('assistanceUsed').optional().isIn(['none', 'learn_mode', 'hint_mode', 'review_mode']),
];

export const evaluateAssessmentValidator = [
  body('submissionId').isMongoId().withMessage('Valid submissionId is required.'),
];
