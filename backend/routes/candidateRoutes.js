import { Router } from 'express';
import {
  applyToJob,
  generateCredential,
  generateRoadmap,
  generateSkillGap,
  getDashboard,
  getEvidence,
  getMyCredentials,
  getProfile,
  getRoadmap,
  listMyApplications,
  listPublishedJobs,
  updateProfile,
  updateRoadmapProgress,
  uploadResume,
  withdrawApplication,
} from '../controllers/candidateController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { resumeUpload } from '../middleware/upload.js';
import {
  roadmapProgressValidator,
  skillGapValidator,
  updateCandidateProfileValidator,
} from '../validators/candidateValidators.js';

const router = Router();

router.use(requireAuth, requireRole('candidate'));

router.get('/dashboard', getDashboard);
router.get('/profile', getProfile);
router.put('/profile', updateCandidateProfileValidator, handleValidationErrors, updateProfile);
router.post('/resume', resumeUpload.single('resume'), uploadResume);
router.post('/skill-gap', skillGapValidator, handleValidationErrors, generateSkillGap);
router.get('/roadmap', getRoadmap);
router.post('/roadmap', generateRoadmap);
router.put('/roadmap/progress', roadmapProgressValidator, handleValidationErrors, updateRoadmapProgress);
router.get('/evidence', getEvidence);
router.get('/credentials', getMyCredentials);
router.post('/credentials', generateCredential);
router.get('/jobs', listPublishedJobs);
router.post('/jobs/:jobId/apply', applyToJob);
router.get('/applications', listMyApplications);
router.put('/applications/:id/withdraw', withdrawApplication);

export default router;
