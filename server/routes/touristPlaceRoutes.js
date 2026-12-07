import { Router } from 'express';
import {
  createTouristPlace,
  deleteTouristPlace,
  getTouristPlace,
  listTouristPlaces,
  updateTouristPlace
} from '../controllers/touristPlaceController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.get('/', listTouristPlaces);
router.get('/:id', getTouristPlace);
router.post('/', requireAdmin, createTouristPlace);
router.patch('/:id', requireAdmin, updateTouristPlace);
router.delete('/:id', requireAdmin, deleteTouristPlace);

export default router;
