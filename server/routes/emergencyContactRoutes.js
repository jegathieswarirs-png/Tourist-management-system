import { Router } from 'express';
import {
  createEmergencyContact,
  deleteEmergencyContact,
  listEmergencyContacts,
  updateEmergencyContact
} from '../controllers/emergencyContactController.js';
import { requireUser } from '../middleware/requireUser.js';

const router = Router();

router.use(requireUser);
router.get('/', listEmergencyContacts);
router.post('/', createEmergencyContact);
router.patch('/:id', updateEmergencyContact);
router.delete('/:id', deleteEmergencyContact);

export default router;
