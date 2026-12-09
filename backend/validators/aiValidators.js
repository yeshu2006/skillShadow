import { body } from 'express-validator';

export const recruiterAIValidator = [
  body('candidateId').isMongoId().withMessage('Valid candidateId is required.'),
  body('jobId').optional({ values: 'falsy' }).isMongoId(),
];
