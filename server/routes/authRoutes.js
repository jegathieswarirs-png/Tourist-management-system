import { Router } from 'express';
import { getAdminLoginConfig, login } from '../controllers/authController.js';

const router = Router();

router.get('/config', getAdminLoginConfig);
router.post('/login', login);

export default router;
