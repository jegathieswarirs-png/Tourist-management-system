import { Router } from 'express';
import {
  createHotel,
  deleteHotel,
  getHotel,
  listHotels,
  updateHotel
} from '../controllers/hotelController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.get('/', listHotels);
router.get('/:id', getHotel);
router.post('/', requireAdmin, createHotel);
router.patch('/:id', requireAdmin, updateHotel);
router.delete('/:id', requireAdmin, deleteHotel);

export default router;
