import { Router } from 'express';
import { listAdminUsers } from '../controllers/adminUserController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.use(requireAdmin);
router.get('/', listAdminUsers);

export default router;
