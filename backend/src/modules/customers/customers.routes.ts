import { Router } from 'express';
import {
  getCustomers, createCustomer, getCustomer,
  updateCustomer, deleteCustomer, addFollowup, getFollowups,
} from './customers.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', requireRole('admin', 'sales', 'accounts', 'warehouse'), getCustomers);
router.post('/', requireRole('admin', 'sales'), createCustomer);
router.get('/:id', requireRole('admin', 'sales', 'accounts', 'warehouse'), getCustomer);
router.put('/:id', requireRole('admin', 'sales'), updateCustomer);
router.delete('/:id', requireRole('admin'), deleteCustomer);
router.post('/:id/followups', requireRole('admin', 'sales'), addFollowup);
router.get('/:id/followups', requireRole('admin', 'sales', 'accounts', 'warehouse'), getFollowups);

export default router;
