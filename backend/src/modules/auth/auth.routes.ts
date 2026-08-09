import { Router } from 'express';
import { login, me, register } from './auth.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();

router.post('/login', login);
router.get('/me', requireAuth, me);
router.post('/register', requireAuth, requireRole('admin'), register);

export default router;
