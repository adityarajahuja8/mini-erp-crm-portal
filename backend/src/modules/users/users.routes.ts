import { Router } from 'express';
import { getUsers, updateUser } from './users.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/', getUsers);
router.put('/:id', updateUser);

export default router;
