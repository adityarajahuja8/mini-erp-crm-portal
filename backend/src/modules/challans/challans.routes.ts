import { Router } from 'express';
import {
  getChallans, createChallan, getChallan,
  updateChallan, confirmChallan, cancelChallan,
} from './challans.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/', getChallans);
router.post('/', requireRole('admin', 'sales'), createChallan);
router.get('/:id', getChallan);
router.put('/:id', requireRole('admin', 'sales'), updateChallan);
router.post('/:id/confirm', requireRole('admin', 'sales'), confirmChallan);
router.post('/:id/cancel', requireRole('admin', 'sales'), cancelChallan);

export default router;
