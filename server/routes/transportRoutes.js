import { Router } from 'express';
import {
  createTransportOption,
  deleteTransportOption,
  getTransportOption,
  listTransportOptions,
  updateTransportOption
} from '../controllers/transportController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.get('/', listTransportOptions);
router.get('/:id', getTransportOption);
router.post('/', requireAdmin, createTransportOption);
router.patch('/:id', requireAdmin, updateTransportOption);
router.delete('/:id', requireAdmin, deleteTransportOption);

export default router;
