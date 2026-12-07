import { Router } from 'express';
import {
  createReview,
  deleteReview,
  listMyReviews,
  listPackageReviews,
  updateReview
} from '../controllers/reviewController.js';
import { requireUser } from '../middleware/requireUser.js';

const router = Router();

router.get('/mine', requireUser, listMyReviews);
router.get('/:packageId', listPackageReviews);
router.post('/:bookingId', requireUser, createReview);
router.patch('/review/:id', requireUser, updateReview);
router.delete('/review/:id', requireUser, deleteReview);

export default router;
