import { Router } from 'express';
import {
  compareCandidates,
  createJob,
  createRecruiterAssessment,
  deleteMyJob,
  getCandidateEvidenceProfile,
  getMyJobById,
  getRecruiterDashboard,
  getRecruiterProfile,
  inviteCandidateToJob,
  listAuthorizedCandidates,
  listMyJobs,
  listRecruiterApplications,
  listRecruiterAssessments,
  updateApplicationStatus,
  updateMyJob,
  updateRecruiterProfile,
} from '../controllers/recruiterController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import {
  applicationStatusValidator,
  compareCandidatesValidator,
  jobValidator,
  recruiterAssessmentValidator,
  updateRecruiterProfileValidator,
} from '../validators/recruiterValidators.js';

const router = Router();

router.use(requireAuth, requireRole('recruiter'));

router.get('/dashboard', getRecruiterDashboard);
router.get('/profile', getRecruiterProfile);
router.put('/profile', updateRecruiterProfileValidator, handleValidationErrors, updateRecruiterProfile);

router.post('/jobs', jobValidator, handleValidationErrors, createJob);
router.get('/jobs', listMyJobs);
router.get('/jobs/:id', getMyJobById);
router.put('/jobs/:id', jobValidator, handleValidationErrors, updateMyJob);
router.delete('/jobs/:id', deleteMyJob);

router.post(
  '/assessments',
  recruiterAssessmentValidator,
  handleValidationErrors,
  createRecruiterAssessment
);
router.get('/assessments', listRecruiterAssessments);

router.get('/candidates', listAuthorizedCandidates);
router.get('/candidates/:id', getCandidateEvidenceProfile);
router.post('/compare', compareCandidatesValidator, handleValidationErrors, compareCandidates);

router.get('/applications', listRecruiterApplications);
router.post('/applications/invite', inviteCandidateToJob);
router.put(
  '/applications/:id/status',
  applicationStatusValidator,
  handleValidationErrors,
  updateApplicationStatus
);

export default router;
