import { Router } from 'express';
import {
  archiveAnnouncementHandler,
  createAnnouncementHandler,
  deleteAnnouncementHandler,
  getAnnouncementHandler,
  listPublicAnnouncementsHandler,
  publishAnnouncementHandler,
  updateAnnouncementHandler,
} from '../controllers/announcementController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { optionalAuthenticate } from '../middleware/optionalAuthenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  announcementIdParamSchema,
  createAnnouncementSchema,
  listPublicAnnouncementsQuerySchema,
  updateAnnouncementSchema,
} from '../validators/announcementValidators.js';

const router = Router();

// Public audience-aware announcements
router.get(
  '/',
  optionalAuthenticate,
  validateRequest(listPublicAnnouncementsQuerySchema, 'query'),
  listPublicAnnouncementsHandler,
);

router.get('/:slug', optionalAuthenticate, getAnnouncementHandler);

// Admin-only management
router.post(
  '/',
  verifyRequestOrigin,
  authenticate,
  authorize('admin'),
  validateRequest(createAnnouncementSchema),
  createAnnouncementHandler,
);

router.patch(
  '/:announcementId',
  verifyRequestOrigin,
  authenticate,
  authorize('admin'),
  validateRequest(announcementIdParamSchema, 'params'),
  validateRequest(updateAnnouncementSchema),
  updateAnnouncementHandler,
);

router.patch(
  '/:announcementId/publish',
  verifyRequestOrigin,
  authenticate,
  authorize('admin'),
  validateRequest(announcementIdParamSchema, 'params'),
  publishAnnouncementHandler,
);

router.patch(
  '/:announcementId/archive',
  verifyRequestOrigin,
  authenticate,
  authorize('admin'),
  validateRequest(announcementIdParamSchema, 'params'),
  archiveAnnouncementHandler,
);

router.delete(
  '/:announcementId',
  verifyRequestOrigin,
  authenticate,
  authorize('admin'),
  validateRequest(announcementIdParamSchema, 'params'),
  deleteAnnouncementHandler,
);

export default router;
