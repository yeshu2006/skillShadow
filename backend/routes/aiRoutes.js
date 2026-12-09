import { Router } from 'express';
import {
  aiInterviewQuestions,
  aiRecruiterSummary,
  aiRoadmapGuidance,
  aiSkillGapExplanation,
  getMyAIUsage,
} from '../controllers/aiController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { recruiterAIValidator } from '../validators/aiValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/usage', getMyAIUsage);

// Candidate AI routes
router.post('/skill-gap-explanation', aiLimiter, requireRole('candidate'), aiSkillGapExplanation);
router.post('/roadmap', aiLimiter, requireRole('candidate'), aiRoadmapGuidance);

// Recruiter AI routes
router.post(
  '/recruiter-summary',
  aiLimiter,
  requireRole('recruiter'),
  recruiterAIValidator,
  handleValidationErrors,
  aiRecruiterSummary
);
router.post(
  '/interview-questions',
  aiLimiter,
  requireRole('recruiter'),
  recruiterAIValidator,
  handleValidationErrors,
  aiInterviewQuestions
);

export default router;
