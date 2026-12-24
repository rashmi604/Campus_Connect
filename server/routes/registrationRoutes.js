import { Router } from 'express';
import {
  getTicketHandler,
  listMyRegistrationsHandler,
  reissueTicketHandler,
} from '../controllers/registrationController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { registrationRateLimiter } from '../middleware/rateLimiters.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  myRegistrationsQuerySchema,
  registrationIdParamSchema,
} from '../validators/registrationValidators.js';

const router = Router();

router.use(authenticate, authorize('student'));

router.get('/me', validateRequest(myRegistrationsQuerySchema, 'query'), listMyRegistrationsHandler);

router.get(
  '/:registrationId/ticket',
  validateRequest(registrationIdParamSchema, 'params'),
  getTicketHandler,
);

router.post(
  '/:registrationId/ticket/reissue',
  verifyRequestOrigin,
  registrationRateLimiter,
  validateRequest(registrationIdParamSchema, 'params'),
  reissueTicketHandler,
);

export default router;
