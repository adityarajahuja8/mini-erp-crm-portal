import { Router } from 'express';
import {
  getProducts, getLowStockProducts, createProduct, getProduct,
  updateProduct, deleteProduct, addStockMovement, getStockMovements,
} from './products.controller';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/low-stock', getLowStockProducts);
router.get('/', getProducts);
router.post('/', requireRole('admin', 'warehouse'), createProduct);
router.get('/:id', getProduct);
router.put('/:id', requireRole('admin', 'warehouse'), updateProduct);
router.delete('/:id', requireRole('admin'), deleteProduct);
router.post('/:id/stock-movement', requireRole('admin', 'warehouse'), addStockMovement);
router.get('/:id/stock-movements', getStockMovements);

export default router;
