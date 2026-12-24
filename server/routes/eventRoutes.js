import { Router } from 'express';
import {
  cancelEventHandler,
  createEventHandler,
  deleteBannerHandler,
  deleteEventHandler,
  getEventDetailsHandler,
  getOrganizerDashboardHandler,
  listOrganizerEventsHandler,
  listPublicEventsHandler,
  publishEventHandler,
  unpublishEventHandler,
  updateEventHandler,
  uploadBannerHandler,
} from '../controllers/eventController.js';
import {
  cancelRegistrationHandler,
  registerForEventHandler,
} from '../controllers/registrationController.js';
import attendanceRoutes from './attendanceRoutes.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { optionalAuthenticate } from '../middleware/optionalAuthenticate.js';
import { registrationRateLimiter } from '../middleware/rateLimiters.js';
import { uploadBannerMiddleware } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  cancelEventSchema,
  createEventSchema,
  eventIdParamSchema,
  listOrganizerEventsQuerySchema,
  listPublicEventsQuerySchema,
  updateEventSchema,
} from '../validators/eventValidators.js';

const router = Router();

// Organizer-specific collection routes (declared before /:identifier)
router.get(
  '/organizer/dashboard',
  authenticate,
  authorize('organizer', 'admin'),
  getOrganizerDashboardHandler,
);

router.get(
  '/organizer/my-events',
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(listOrganizerEventsQuerySchema, 'query'),
  listOrganizerEventsHandler,
);

// Public event discovery
router.get('/', validateRequest(listPublicEventsQuerySchema, 'query'), listPublicEventsHandler);

// Create event (organizer / admin)
router.post(
  '/',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(createEventSchema),
  createEventHandler,
);

// Event details by ObjectId or slug (optional auth reveals owner/confirmed-student fields)
router.get('/:identifier', optionalAuthenticate, getEventDetailsHandler);

// Organizer event management actions
router.patch(
  '/:eventId',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(eventIdParamSchema, 'params'),
  validateRequest(updateEventSchema),
  updateEventHandler,
);

router.patch(
  '/:eventId/publish',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(eventIdParamSchema, 'params'),
  publishEventHandler,
);

router.patch(
  '/:eventId/unpublish',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(eventIdParamSchema, 'params'),
  unpublishEventHandler,
);

router.patch(
  '/:eventId/cancel',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(eventIdParamSchema, 'params'),
  validateRequest(cancelEventSchema),
  cancelEventHandler,
);

router.post(
  '/:eventId/banner',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(eventIdParamSchema, 'params'),
  uploadBannerMiddleware,
  uploadBannerHandler,
);

router.delete(
  '/:eventId/banner',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(eventIdParamSchema, 'params'),
  deleteBannerHandler,
);

router.delete(
  '/:eventId',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(eventIdParamSchema, 'params'),
  deleteEventHandler,
);

// Student event registration routes
router.post(
  '/:eventId/register',
  verifyRequestOrigin,
  registrationRateLimiter,
  authenticate,
  authorize('student'),
  validateRequest(eventIdParamSchema, 'params'),
  registerForEventHandler,
);

router.delete(
  '/:eventId/register',
  verifyRequestOrigin,
  registrationRateLimiter,
  authenticate,
  authorize('student'),
  validateRequest(eventIdParamSchema, 'params'),
  cancelRegistrationHandler,
);

// Organizer attendance & CSV export routes
router.use('/:eventId', attendanceRoutes);

export default router;
