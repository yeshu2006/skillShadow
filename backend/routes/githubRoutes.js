import { Router } from 'express';
import { getPublicGithubRepos } from '../controllers/githubController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/repos/:username', requireAuth, getPublicGithubRepos);

export default router;
