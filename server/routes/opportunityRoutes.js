import { Router } from 'express';
import {
  createOpportunityHandler,
  deleteOpportunityBannerHandler,
  deleteOpportunityHandler,
  getOpportunityDetailsHandler,
  getSavedStatusHandler,
  listMyOpportunitiesHandler,
  listPublicOpportunitiesHandler,
  listSavedOpportunitiesHandler,
  saveOpportunityHandler,
  unsaveOpportunityHandler,
  updateOpportunityHandler,
  uploadOpportunityBannerHandler,
} from '../controllers/opportunityController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { optionalAuthenticate } from '../middleware/optionalAuthenticate.js';
import { uploadOpportunityBannerMiddleware } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  createOpportunitySchema,
  listManagedOpportunitiesQuerySchema,
  listPublicOpportunitiesQuerySchema,
  listSavedOpportunitiesQuerySchema,
  opportunityIdParamSchema,
  updateOpportunitySchema,
} from '../validators/opportunityValidators.js';

const router = Router();

// Static routes declared before /:identifier
router.get(
  '/saved/me',
  authenticate,
  authorize('student'),
  validateRequest(listSavedOpportunitiesQuerySchema, 'query'),
  listSavedOpportunitiesHandler,
);

router.get(
  '/manage/mine',
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(listManagedOpportunitiesQuerySchema, 'query'),
  listMyOpportunitiesHandler,
);

// Public opportunity discovery
router.get(
  '/',
  optionalAuthenticate,
  validateRequest(listPublicOpportunitiesQuerySchema, 'query'),
  listPublicOpportunitiesHandler,
);

// Create opportunity (organizer / admin)
router.post(
  '/',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(createOpportunitySchema),
  createOpportunityHandler,
);

// Student bookmark routes
router.post(
  '/:opportunityId/save',
  verifyRequestOrigin,
  authenticate,
  authorize('student'),
  validateRequest(opportunityIdParamSchema, 'params'),
  saveOpportunityHandler,
);

router.delete(
  '/:opportunityId/save',
  verifyRequestOrigin,
  authenticate,
  authorize('student'),
  validateRequest(opportunityIdParamSchema, 'params'),
  unsaveOpportunityHandler,
);

router.get(
  '/:opportunityId/saved-status',
  authenticate,
  authorize('student'),
  validateRequest(opportunityIdParamSchema, 'params'),
  getSavedStatusHandler,
);

// Opportunity details (ObjectId or slug)
router.get('/:identifier', optionalAuthenticate, getOpportunityDetailsHandler);

// Organizer / admin updates & deletion
router.patch(
  '/:opportunityId',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(opportunityIdParamSchema, 'params'),
  validateRequest(updateOpportunitySchema),
  updateOpportunityHandler,
);

router.post(
  '/:opportunityId/banner',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(opportunityIdParamSchema, 'params'),
  uploadOpportunityBannerMiddleware,
  uploadOpportunityBannerHandler,
);

router.delete(
  '/:opportunityId/banner',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(opportunityIdParamSchema, 'params'),
  deleteOpportunityBannerHandler,
);

router.delete(
  '/:opportunityId',
  verifyRequestOrigin,
  authenticate,
  authorize('organizer', 'admin'),
  validateRequest(opportunityIdParamSchema, 'params'),
  deleteOpportunityHandler,
);

export default router;
