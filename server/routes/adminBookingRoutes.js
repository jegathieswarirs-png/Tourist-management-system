import { Router } from 'express';
import {
  listAdminBookings,
  updateBookingStatus
} from '../controllers/adminBookingController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.use(requireAdmin);
router.get('/', listAdminBookings);
router.patch('/:id/status', updateBookingStatus);

export default router;
