import { Router } from 'express';
import {
  deleteNotificationHandler,
  getUnreadCountHandler,
  listNotificationsHandler,
  markAllReadHandler,
  markNotificationReadHandler,
} from '../controllers/notificationController.js';
import { authenticate } from '../middleware/authenticate.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from '../validators/notificationValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', validateRequest(listNotificationsQuerySchema, 'query'), listNotificationsHandler);
router.get('/unread-count', getUnreadCountHandler);
router.patch('/read-all', verifyRequestOrigin, markAllReadHandler);
router.patch(
  '/:notificationId/read',
  verifyRequestOrigin,
  validateRequest(notificationIdParamSchema, 'params'),
  markNotificationReadHandler,
);
router.delete(
  '/:notificationId',
  verifyRequestOrigin,
  validateRequest(notificationIdParamSchema, 'params'),
  deleteNotificationHandler,
);

export default router;
