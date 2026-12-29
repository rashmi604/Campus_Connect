import {
  attachOpportunityBanner,
  createOpportunity,
  deleteOpportunity,
  getOpportunityDetails,
  getSavedStatus,
  listMyOpportunities,
  listPublicOpportunities,
  listSavedOpportunities,
  removeOpportunityBanner,
  saveOpportunity,
  unsaveOpportunity,
  updateOpportunity,
} from '../services/opportunityService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const listPublicOpportunitiesHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listPublicOpportunities(query, req.user || null);
    return sendSuccess(res, {
      message: 'Opportunities fetched successfully.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const listMyOpportunitiesHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listMyOpportunities(req.user, query);
    return sendSuccess(res, {
      message: 'Managed opportunities fetched successfully.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getOpportunityDetailsHandler = async (req, res, next) => {
  try {
    const opportunity = await getOpportunityDetails(req.params.identifier, req.user || null);
    return sendSuccess(res, {
      message: 'Opportunity details fetched successfully.',
      opportunity,
    });
  } catch (error) {
    return next(error);
  }
};

export const createOpportunityHandler = async (req, res, next) => {
  try {
    const opportunity = await createOpportunity(req.validated?.body || req.body, req.user);
    return sendSuccess(res, {
      statusCode: 201,
      message:
        req.user.role === 'admin'
          ? 'Opportunity created and approved.'
          : 'Opportunity submitted for admin moderation.',
      opportunity,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateOpportunityHandler = async (req, res, next) => {
  try {
    const opportunity = await updateOpportunity(
      req.params.opportunityId,
      req.validated?.body || req.body,
      req.user,
    );
    return sendSuccess(res, {
      message: 'Opportunity updated successfully.',
      opportunity,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteOpportunityHandler = async (req, res, next) => {
  try {
    const result = await deleteOpportunity(req.params.opportunityId, req.user);
    return sendSuccess(res, {
      message: 'Opportunity deleted successfully.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const saveOpportunityHandler = async (req, res, next) => {
  try {
    const result = await saveOpportunity(req.params.opportunityId, req.user.id);
    return sendSuccess(res, {
      statusCode: result.alreadySaved ? 200 : 201,
      message: result.alreadySaved
        ? 'Opportunity is already in your saved list.'
        : 'Opportunity saved to your bookmarks.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const unsaveOpportunityHandler = async (req, res, next) => {
  try {
    const result = await unsaveOpportunity(req.params.opportunityId, req.user.id);
    return sendSuccess(res, {
      message: 'Opportunity removed from your saved list.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSavedStatusHandler = async (req, res, next) => {
  try {
    const result = await getSavedStatus(req.params.opportunityId, req.user.id);
    return sendSuccess(res, {
      message: 'Saved status fetched.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const uploadOpportunityBannerHandler = async (req, res, next) => {
  try {
    const opportunity = await attachOpportunityBanner(
      req.params.opportunityId,
      req.bannerFile.buffer,
      req.user,
    );
    return sendSuccess(res, {
      message: 'Opportunity banner uploaded successfully.',
      opportunity,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteOpportunityBannerHandler = async (req, res, next) => {
  try {
    const opportunity = await removeOpportunityBanner(req.params.opportunityId, req.user);
    return sendSuccess(res, {
      message: 'Opportunity banner removed successfully.',
      opportunity,
    });
  } catch (error) {
    return next(error);
  }
};

export const listSavedOpportunitiesHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listSavedOpportunities(req.user.id, query);
    return sendSuccess(res, {
      message: 'Saved opportunities fetched successfully.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};
