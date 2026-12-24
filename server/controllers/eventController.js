import {
  cancelEvent,
  createEvent,
  deleteDraftEvent,
  getEventByIdentifier,
  getOrganizerDashboardStats,
  listOrganizerEvents,
  listPublicEvents,
  publishEvent,
  removeEventBanner,
  unpublishEvent,
  updateEvent,
  updateEventBanner,
} from '../services/eventService.js';
import { deleteCloudinaryAsset } from '../services/profileImageService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const createEventHandler = async (req, res) => {
  const event = await createEvent(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Event draft created successfully.',
    event,
  });
};

export const listOrganizerEventsHandler = async (req, res) => {
  const query = req.validated?.query || req.query;
  const data = await listOrganizerEvents(req.user, query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer events retrieved successfully.',
    ...data,
  });
};

export const getOrganizerDashboardHandler = async (req, res) => {
  const data = await getOrganizerDashboardStats(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer dashboard statistics retrieved.',
    ...data,
  });
};

export const listPublicEventsHandler = async (req, res) => {
  const query = req.validated?.query || req.query;
  const data = await listPublicEvents(query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Published events retrieved successfully.',
    ...data,
  });
};

export const getEventDetailsHandler = async (req, res) => {
  const data = await getEventByIdentifier(req.params.identifier, req.user || null);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event details retrieved successfully.',
    ...data,
  });
};

export const updateEventHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const event = await updateEvent(eventId, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event updated successfully.',
    event,
  });
};

export const publishEventHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const event = await publishEvent(eventId, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event published successfully.',
    event,
  });
};

export const unpublishEventHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const event = await unpublishEvent(eventId, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event moved back to Draft.',
    event,
  });
};

export const cancelEventHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const event = await cancelEvent(eventId, req.user, req.body?.reason || '');
  return sendSuccess(res, {
    statusCode: 200,
    message:
      'Event cancelled. New registrations are blocked and historical registration records are preserved.',
    event,
  });
};

export const deleteEventHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const { deletedEventId, bannerPublicId } = await deleteDraftEvent(eventId, req.user);
  if (bannerPublicId) {
    await deleteCloudinaryAsset(bannerPublicId);
  }
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Draft event deleted successfully.',
    deletedEventId,
  });
};

export const uploadBannerHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const event = await updateEventBanner(eventId, req.user, req.bannerFile.buffer);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event banner uploaded successfully.',
    event,
  });
};

export const deleteBannerHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const event = await removeEventBanner(eventId, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event banner removed successfully.',
    event,
  });
};
