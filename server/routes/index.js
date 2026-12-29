import { Router } from 'express';
import adminRoutes from './adminRoutes.js';
import announcementRoutes from './announcementRoutes.js';
import authRoutes from './authRoutes.js';
import eventRoutes from './eventRoutes.js';
import healthRoutes from './healthRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import opportunityRoutes from './opportunityRoutes.js';
import registrationRoutes from './registrationRoutes.js';
import studentRoutes from './studentRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/events', eventRoutes);
router.use('/registrations', registrationRoutes);
router.use('/opportunities', opportunityRoutes);
router.use('/notifications', notificationRoutes);
router.use('/announcements', announcementRoutes);
router.use('/admin', adminRoutes);

export default router;
