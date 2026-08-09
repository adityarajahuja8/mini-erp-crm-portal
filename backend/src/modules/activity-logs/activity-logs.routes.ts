import { Router } from 'express';
import { getActivityLogs } from './activity-logs.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();

// Only Admin can view activity audit logs; immutable append-only records
router.use(requireAuth, requireRole('admin'));

router.get('/', getActivityLogs);

export default router;
