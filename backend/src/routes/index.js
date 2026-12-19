import { Router } from 'express';
import adminRoutes from './adminRoutes.js';
import authRoutes from './authRoutes.js';
import healthRoutes from './healthRoutes.js';
import publicRoutes from './publicRoutes.js';
import registrationRoutes from './registrationRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/public', publicRoutes);
router.use('/registrations', registrationRoutes);
router.use('/admin', adminRoutes);

export default router;
