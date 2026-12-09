import { Router } from 'express';
import {
  createSubmission,
  getAssignmentById,
  getModuleById,
  listAssignments,
  listCompetencies,
  listModules,
  listMySubmissions,
} from '../controllers/learningController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { submissionValidator } from '../validators/learningValidators.js';

const router = Router();

router.get('/competencies', listCompetencies);
router.get('/modules', requireAuth, listModules);
router.get('/modules/:id', requireAuth, getModuleById);
router.get('/assignments', requireAuth, listAssignments);
router.get('/assignments/:id', requireAuth, getAssignmentById);
router.get('/submissions', requireAuth, requireRole('candidate'), listMySubmissions);
router.post(
  '/submissions',
  requireAuth,
  requireRole('candidate'),
  submissionValidator,
  handleValidationErrors,
  createSubmission
);

export default router;
