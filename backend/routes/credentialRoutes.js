import { Router } from 'express';
import { verifyCredentialPublic } from '../controllers/credentialController.js';

const router = Router();

router.get('/:id/verify', verifyCredentialPublic);

export default router;
