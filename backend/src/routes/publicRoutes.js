import { Router } from 'express';
import * as publicController from '../controllers/publicController.js';

const router = Router();

router.get('/ppdb-info', publicController.getPpdbInfo);
router.get('/programs', publicController.getPrograms);
router.get('/schedules', publicController.getSchedules);
router.get('/requirements', publicController.getRequirements);
router.get('/faqs', publicController.getFaqs);

export default router;
