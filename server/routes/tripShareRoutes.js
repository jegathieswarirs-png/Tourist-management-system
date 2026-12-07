import { Router } from 'express';
import {
  createTripShare,
  getSharedTrip,
  listTripShares,
  revokeTripShare
} from '../controllers/tripShareController.js';
import { requireUser } from '../middleware/requireUser.js';

const router = Router();

router.get('/shared/:token', getSharedTrip);
router.use(requireUser);
router.get('/', listTripShares);
router.post('/:bookingId', createTripShare);
router.delete('/:id', revokeTripShare);

export default router;
