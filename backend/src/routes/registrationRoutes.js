import { Router } from 'express';
import * as registrationController from '../controllers/registrationController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { handleDocumentUpload } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(authenticate, authorize('parent'));

router.get('/me', registrationController.getMyRegistration);
router.get('/me/status', registrationController.getMyStatus);
router.post('/', registrationController.createRegistration);
router.put('/:registrationNumber/draft', registrationController.updateDraft);
router.post('/:registrationNumber/documents/:docKey', handleDocumentUpload, registrationController.uploadDocument);
router.delete('/:registrationNumber/documents/:docKey', registrationController.deleteDocument);
router.post('/:registrationNumber/submit', registrationController.submitRegistration);

export default router;
