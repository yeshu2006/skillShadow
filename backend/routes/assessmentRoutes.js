import { Router } from 'express';
import {
  addHumanReview,
  evaluateSubmission,
  getAssessmentById,
  getAssessmentHistory,
} from '../controllers/assessmentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { evaluateAssessmentValidator } from '../validators/learningValidators.js';

const router = Router();

router.use(requireAuth);

router.post(
  '/evaluate',
  requireRole('candidate'),
  evaluateAssessmentValidator,
  handleValidationErrors,
  evaluateSubmission
);
router.get('/history/:candidateId', getAssessmentHistory);
router.get('/:id', getAssessmentById);
router.post('/:id/human-review', requireRole('recruiter'), addHumanReview);

export default router;
