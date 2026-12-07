import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  listUserBookings
} from '../controllers/bookingController.js';
import { requireUser } from '../middleware/requireUser.js';

const router = Router();

router.use(requireUser);
router.get('/', listUserBookings);
router.post('/', createBooking);
router.patch('/:id/cancel', cancelBooking);

export default router;
