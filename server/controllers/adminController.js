import {
  getAdminUserDetails,
  listAdminEvents,
  listAdminOpportunities,
  listAdminUsers,
  moderateCancelEvent,
  moderateOpportunity,
  updateAdminUserRole,
  updateAdminUserStatus,
} from '../services/adminService.js';
import { listAdminAnnouncements } from '../services/announcementService.js';
import { listAuditLogs } from '../services/auditService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const listAdminUsersHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listAdminUsers(query);
    return sendSuccess(res, { message: 'Users fetched.', ...result });
  } catch (error) {
    return next(error);
  }
};

export const getAdminUserHandler = async (req, res, next) => {
  try {
    const user = await getAdminUserDetails(req.params.userId);
    return sendSuccess(res, { message: 'User details fetched.', user });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminUserStatusHandler = async (req, res, next) => {
  try {
    const user = await updateAdminUserStatus(
      req.params.userId,
      req.validated?.body || req.body,
      req.user,
      req.ip || '',
    );
    return sendSuccess(res, {
      message: `User account ${user.accountStatus === 'suspended' ? 'suspended' : 'reactivated'}.`,
      user,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminUserRoleHandler = async (req, res, next) => {
  try {
    const user = await updateAdminUserRole(
      req.params.userId,
      req.validated?.body || req.body,
      req.user,
      req.ip || '',
    );
    return sendSuccess(res, {
      message: `User role updated to ${user.role}.`,
      user,
    });
  } catch (error) {
    return next(error);
  }
};

export const listAdminEventsHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listAdminEvents(query);
    return sendSuccess(res, { message: 'Events fetched.', ...result });
  } catch (error) {
    return next(error);
  }
};

export const moderateCancelEventHandler = async (req, res, next) => {
  try {
    const { reason } = req.validated?.body || req.body;
    const event = await moderateCancelEvent(req.params.eventId, reason, req.user, req.ip || '');
    return sendSuccess(res, { message: 'Event cancelled by moderation.', event });
  } catch (error) {
    return next(error);
  }
};

export const listAdminOpportunitiesHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listAdminOpportunities(query);
    return sendSuccess(res, { message: 'Opportunities fetched.', ...result });
  } catch (error) {
    return next(error);
  }
};

export const moderateOpportunityHandler = async (req, res, next) => {
  try {
    const opportunity = await moderateOpportunity(
      req.params.opportunityId,
      req.validated?.body || req.body,
      req.user,
      req.ip || '',
    );
    return sendSuccess(res, {
      message: 'Opportunity moderation updated.',
      opportunity,
    });
  } catch (error) {
    return next(error);
  }
};

export const listAdminAnnouncementsHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listAdminAnnouncements(query);
    return sendSuccess(res, { message: 'Announcements fetched.', ...result });
  } catch (error) {
    return next(error);
  }
};

export const listAuditLogsHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listAuditLogs(query);
    return sendSuccess(res, { message: 'Audit logs fetched.', ...result });
  } catch (error) {
    return next(error);
  }
};
