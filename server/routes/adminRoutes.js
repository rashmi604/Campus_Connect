import { Router } from 'express';
import {
  getAdminUserHandler,
  listAdminAnnouncementsHandler,
  listAdminEventsHandler,
  listAdminOpportunitiesHandler,
  listAdminUsersHandler,
  listAuditLogsHandler,
  moderateCancelEventHandler,
  moderateOpportunityHandler,
  updateAdminUserRoleHandler,
  updateAdminUserStatusHandler,
} from '../controllers/adminController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  adminListEventsQuerySchema,
  adminListOpportunitiesQuerySchema,
  adminListUsersQuerySchema,
  auditLogsQuerySchema,
  moderateEventCancelSchema,
  moderateOpportunitySchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from '../validators/adminValidators.js';
import { listAdminAnnouncementsQuerySchema } from '../validators/announcementValidators.js';
import { eventIdParamSchema } from '../validators/eventValidators.js';
import { opportunityIdParamSchema } from '../validators/opportunityValidators.js';

const router = Router();

router.use(authenticate, authorize('admin'));

// Users
router.get('/users', validateRequest(adminListUsersQuerySchema, 'query'), listAdminUsersHandler);
router.get('/users/:userId', validateRequest(userIdParamSchema, 'params'), getAdminUserHandler);
router.patch(
  '/users/:userId/status',
  verifyRequestOrigin,
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(updateUserStatusSchema),
  updateAdminUserStatusHandler,
);
router.patch(
  '/users/:userId/role',
  verifyRequestOrigin,
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(updateUserRoleSchema),
  updateAdminUserRoleHandler,
);

// Events moderation
router.get('/events', validateRequest(adminListEventsQuerySchema, 'query'), listAdminEventsHandler);
router.patch(
  '/events/:eventId/cancel',
  verifyRequestOrigin,
  validateRequest(eventIdParamSchema, 'params'),
  validateRequest(moderateEventCancelSchema),
  moderateCancelEventHandler,
);

// Opportunities moderation
router.get(
  '/opportunities',
  validateRequest(adminListOpportunitiesQuerySchema, 'query'),
  listAdminOpportunitiesHandler,
);
router.patch(
  '/opportunities/:opportunityId/moderate',
  verifyRequestOrigin,
  validateRequest(opportunityIdParamSchema, 'params'),
  validateRequest(moderateOpportunitySchema),
  moderateOpportunityHandler,
);

// Announcements overview
router.get(
  '/announcements',
  validateRequest(listAdminAnnouncementsQuerySchema, 'query'),
  listAdminAnnouncementsHandler,
);

// Audit logs
router.get('/audit-logs', validateRequest(auditLogsQuerySchema, 'query'), listAuditLogsHandler);

export default router;
