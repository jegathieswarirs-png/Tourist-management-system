import { Router } from 'express';
import {
  createTourPackage,
  deleteTourPackage,
  getTourPackage,
  listTourPackages,
  updateTourPackage
} from '../controllers/tourPackageController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.get('/', listTourPackages);
router.get('/:id', getTourPackage);
router.post('/', requireAdmin, createTourPackage);
router.patch('/:id', requireAdmin, updateTourPackage);
router.delete('/:id', requireAdmin, deleteTourPackage);

export default router;
