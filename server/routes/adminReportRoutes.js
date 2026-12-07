import { Router } from 'express';
import { getAdminReport } from '../controllers/adminReportController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.use(requireAdmin);
router.get('/', getAdminReport);

export default router;
