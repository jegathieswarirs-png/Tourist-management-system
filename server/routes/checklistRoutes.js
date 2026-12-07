import { Router } from 'express';
import {
  createChecklistItem,
  deleteChecklistItem,
  listChecklistItems,
  updateChecklistItem
} from '../controllers/checklistController.js';
import { requireUser } from '../middleware/requireUser.js';

const router = Router();

router.use(requireUser);
router.get('/', listChecklistItems);
router.post('/', createChecklistItem);
router.patch('/:id', updateChecklistItem);
router.delete('/:id', deleteChecklistItem);

export default router;
