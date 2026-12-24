import { Router } from 'express';
import {
  checkInHandler,
  exportAttendeesCsvHandler,
  getAttendanceHandler,
  getAttendanceStatsHandler,
} from '../controllers/attendanceController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { attendanceRateLimiter } from '../middleware/rateLimiters.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { eventIdParamSchema } from '../validators/eventValidators.js';
import {
  attendanceListQuerySchema,
  checkInBodySchema,
} from '../validators/registrationValidators.js';

const router = Router({ mergeParams: true });

router.use(authenticate, authorize('organizer', 'admin'));

router.post(
  '/attendance/check-in',
  verifyRequestOrigin,
  attendanceRateLimiter,
  validateRequest(eventIdParamSchema, 'params'),
  validateRequest(checkInBodySchema),
  checkInHandler,
);

router.get(
  '/attendance/stats',
  validateRequest(eventIdParamSchema, 'params'),
  getAttendanceStatsHandler,
);

router.get(
  '/attendance',
  validateRequest(eventIdParamSchema, 'params'),
  validateRequest(attendanceListQuerySchema, 'query'),
  getAttendanceHandler,
);

router.get(
  '/attendees/export',
  validateRequest(eventIdParamSchema, 'params'),
  exportAttendeesCsvHandler,
);

export default router;
