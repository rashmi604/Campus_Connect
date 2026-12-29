import {
  archiveAnnouncement,
  createAnnouncement,
  deleteAnnouncement,
  getPublicAnnouncementBySlug,
  listPublicAnnouncements,
  publishAnnouncement,
  updateAnnouncement,
} from '../services/announcementService.js';
import { recordAuditLog } from '../services/auditService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const listPublicAnnouncementsHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listPublicAnnouncements(query, req.user || null);
    return sendSuccess(res, {
      message: 'Announcements fetched successfully.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAnnouncementHandler = async (req, res, next) => {
  try {
    const announcement = await getPublicAnnouncementBySlug(req.params.slug, req.user || null);
    return sendSuccess(res, {
      message: 'Announcement fetched successfully.',
      announcement,
    });
  } catch (error) {
    return next(error);
  }
};

export const createAnnouncementHandler = async (req, res, next) => {
  try {
    const announcement = await createAnnouncement(req.validated?.body || req.body, req.user);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Announcement draft created.',
      announcement,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAnnouncementHandler = async (req, res, next) => {
  try {
    const announcement = await updateAnnouncement(
      req.params.announcementId,
      req.validated?.body || req.body,
      req.user,
    );
    return sendSuccess(res, {
      message: 'Announcement updated.',
      announcement,
    });
  } catch (error) {
    return next(error);
  }
};

export const publishAnnouncementHandler = async (req, res, next) => {
  try {
    const announcement = await publishAnnouncement(req.params.announcementId, req.user);
    await recordAuditLog({
      actorId: req.user.id,
      action: 'announcement.published',
      targetType: 'Announcement',
      targetId: announcement.id,
      metadata: { title: announcement.title, audience: announcement.audience, priority: announcement.priority },
      ipAddress: req.ip || '',
    });
    return sendSuccess(res, {
      message: 'Announcement published and audience notified.',
      announcement,
    });
  } catch (error) {
    return next(error);
  }
};

export const archiveAnnouncementHandler = async (req, res, next) => {
  try {
    const announcement = await archiveAnnouncement(req.params.announcementId, req.user);
    await recordAuditLog({
      actorId: req.user.id,
      action: 'announcement.archived',
      targetType: 'Announcement',
      targetId: announcement.id,
      metadata: { title: announcement.title },
      ipAddress: req.ip || '',
    });
    return sendSuccess(res, {
      message: 'Announcement archived.',
      announcement,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAnnouncementHandler = async (req, res, next) => {
  try {
    const result = await deleteAnnouncement(req.params.announcementId);
    return sendSuccess(res, {
      message: 'Announcement draft deleted.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};
