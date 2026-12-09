import { Router } from 'express';
import { getMe, login, logout, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { loginValidator, registerValidator } from '../validators/authValidators.js';

const router = Router();

router.post('/register', authLimiter, registerValidator, handleValidationErrors, register);
router.post('/login', authLimiter, loginValidator, handleValidationErrors, login);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);

export default router;
