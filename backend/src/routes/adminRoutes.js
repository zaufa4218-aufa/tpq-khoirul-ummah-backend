import { Router } from 'express';
import * as adminApplicantController from '../controllers/adminApplicantController.js';
import * as adminConfigController from '../controllers/adminConfigController.js';
import * as reportController from '../controllers/reportController.js';
import * as verificationController from '../controllers/verificationController.js';
import * as whatsappController from '../controllers/whatsappController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', adminApplicantController.getDashboard);

router.get('/applicants', adminApplicantController.listApplicants);
router.get('/applicants/:registrationNumber', adminApplicantController.getApplicantDetail);
router.put('/applicants/:registrationNumber', adminApplicantController.updateApplicant);

router.get('/verifications', verificationController.listVerifications);
router.patch(
  '/applicants/:registrationNumber/documents/:docKey',
  verificationController.toggleDocumentVerification
);
router.patch('/applicants/:registrationNumber/status', verificationController.updateVerificationStatus);
router.patch('/applicants/:registrationNumber/decision', verificationController.setFinalDecision);

router.get('/reports', reportController.getReports);

router.put('/schedules/:id', adminConfigController.updateSchedule);
router.put('/settings/:key', adminConfigController.updateSetting);
router.post('/faqs', adminConfigController.createFaq);
router.put('/faqs/:id', adminConfigController.updateFaq);
router.delete('/faqs/:id', adminConfigController.deleteFaq);

router.get('/whatsapp/status', whatsappController.getDeviceStatus);
router.post('/whatsapp/send', whatsappController.sendMessage);
router.post('/whatsapp/notify/:registrationNumber', whatsappController.notifyApplicant);

export default router;
