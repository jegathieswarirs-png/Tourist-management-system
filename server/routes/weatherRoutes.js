import { Router } from 'express';
import { getWeatherForPlace } from '../controllers/weatherController.js';

const router = Router();

router.get('/:destinationId', getWeatherForPlace);

export default router;
