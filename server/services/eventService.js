import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { ApiError } from '../utils/ApiError.js';
import { emitLifecycleEvent, LIFECYCLE_EVENTS } from '../utils/eventLifecycleHooks.js';
import { generateUniqueEventSlug } from '../utils/slugUtils.js';
import { deleteCloudinaryAsset, uploadEventBanner } from './profileImageService.js';

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const assertOrganizerOrAdminOwnership = (event, user) => {
  const ownerId = event.organizer?._id?.toString?.() || event.organizer?.toString?.();
  if (user.role === 'admin' || (user.role === 'organizer' && ownerId === user.id)) {
    return;
  }
  throw new ApiError(403, 'You do not have permission to manage this event.');
};

export const formatPublicEvent = (eventDoc, { includeOrganizerPrivate = false, isConfirmedStudent = false } = {}) => {
  const now = new Date();
  const organizerObj =
    eventDoc.organizer && typeof eventDoc.organizer === 'object' && eventDoc.organizer.fullName
      ? {
          id: eventDoc.organizer._id?.toString?.() || eventDoc.organizer.id,
          fullName: eventDoc.organizer.fullName,
          college: eventDoc.organizer.college || '',
        }
      : null;

  const remainingSeats = Math.max(0, (eventDoc.capacity || 0) - (eventDoc.registeredCount || 0));
  const isRegistrationOpen =
    eventDoc.status === 'Published' &&
    new Date(eventDoc.registrationDeadline) > now &&
    new Date(eventDoc.startDate) > now &&
    remainingSeats > 0;

  const payload = {
    id: eventDoc._id.toString(),
    title: eventDoc.title,
    slug: eventDoc.slug,
    shortDescription:
      eventDoc.shortDescription || (eventDoc.description || '').slice(0, 180),
    description: eventDoc.description,
    category: eventDoc.category,
    bannerImage: eventDoc.bannerImage || null,
    venue: eventDoc.venue || '',
    eventMode: eventDoc.eventMode,
    hasOnlineMeeting: Boolean(eventDoc.onlineMeetingUrl),
    startDate: eventDoc.startDate,
    endDate: eventDoc.endDate,
    registrationDeadline: eventDoc.registrationDeadline,
    capacity: eventDoc.capacity,
    registeredCount: eventDoc.registeredCount || 0,
    remainingSeats,
    isRegistrationOpen,
    status: eventDoc.status,
    requirements: eventDoc.requirements || '',
    eligibility: eventDoc.eligibility || 'Open to all students',
    tags: Array.isArray(eventDoc.tags) ? eventDoc.tags : [],
    organizer: organizerObj,
    createdAt: eventDoc.createdAt,
    updatedAt: eventDoc.updatedAt,
  };

  if (includeOrganizerPrivate || isConfirmedStudent) {
    payload.onlineMeetingUrl = eventDoc.onlineMeetingUrl || '';
  }

  if (includeOrganizerPrivate) {
    payload.contactEmail = eventDoc.contactEmail || '';
  }

  if (includeOrganizerPrivate || eventDoc.status === 'Cancelled') {
    payload.cancelledReason = eventDoc.cancelledReason || '';
  }

  return payload;
};

export const createEvent = async (organizerId, data) => {
  const slug = await generateUniqueEventSlug(data.title);

  const event = await Event.create({
    title: data.title,
    slug,
    shortDescription: data.shortDescription || data.description.slice(0, 180),
    description: data.description,
    category: data.category,
    organizer: organizerId,
    venue: data.venue || '',
    eventMode: data.eventMode,
    onlineMeetingUrl: data.onlineMeetingUrl || '',
    startDate: data.startDate,
    endDate: data.endDate,
    registrationDeadline: data.registrationDeadline,
    capacity: data.capacity,
    registeredCount: 0,
    status: 'Draft',
    requirements: data.requirements || '',
    eligibility: data.eligibility || 'Open to all students',
    contactEmail: data.contactEmail || '',
    tags: data.tags || [],
  });

  await event.populate('organizer', 'fullName college');
  return formatPublicEvent(event, { includeOrganizerPrivate: true });
};

export const listOrganizerEvents = async (user, query) => {
  const filter = user.role === 'admin' ? {} : { organizer: user.id };

  if (query.status) {
    filter.status = query.status;
  }
  if (query.category) {
    filter.category = query.category;
  }
  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { title: safeRegex },
      { shortDescription: safeRegex },
      { venue: safeRegex },
      { tags: safeRegex },
    ];
  }

  const sortMap = {
    recent: { createdAt: -1 },
    upcoming: { startDate: 1 },
    popular: { registeredCount: -1, startDate: 1 },
    deadline: { registrationDeadline: 1 },
  };
  const sort = sortMap[query.sort] || sortMap.recent;
  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('organizer', 'fullName college')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  return {
    events: events.map((item) => formatPublicEvent(item, { includeOrganizerPrivate: true })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getOrganizerDashboardStats = async (user) => {
  const matchStage =
    user.role === 'admin'
      ? {}
      : { organizer: new mongoose.Types.ObjectId(user.id) };
  const now = new Date();

  const organizerEventIds = await Event.find(matchStage).distinct('_id');

  const [
    totalEvents,
    publishedEvents,
    draftEvents,
    cancelledEvents,
    completedEvents,
    upcomingEvents,
    registrationAgg,
    recentEvents,
  ] = await Promise.all([
    Event.countDocuments(matchStage),
    Event.countDocuments({ ...matchStage, status: 'Published' }),
    Event.countDocuments({ ...matchStage, status: 'Draft' }),
    Event.countDocuments({ ...matchStage, status: 'Cancelled' }),
    Event.countDocuments({ ...matchStage, status: 'Completed' }),
    Event.countDocuments({
      ...matchStage,
      status: 'Published',
      startDate: { $gt: now },
    }),
    Registration.aggregate([
      { $match: { event: { $in: organizerEventIds } } },
      {
        $group: {
          _id: null,
          totalRegistrations: { $sum: 1 },
          confirmedRegistrations: {
            $sum: { $cond: [{ $eq: ['$registrationStatus', 'Confirmed'] }, 1, 0] },
          },
          checkedInCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$registrationStatus', 'Confirmed'] },
                    { $eq: ['$attendanceStatus', 'Checked In'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Event.find(matchStage)
      .populate('organizer', 'fullName college')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const regStats = registrationAgg[0] || {
    totalRegistrations: 0,
    confirmedRegistrations: 0,
    checkedInCount: 0,
  };
  const pendingAttendance = Math.max(
    0,
    regStats.confirmedRegistrations - regStats.checkedInCount,
  );
  const attendancePercentage =
    regStats.confirmedRegistrations > 0
      ? Math.round((regStats.checkedInCount / regStats.confirmedRegistrations) * 100)
      : 0;

  return {
    stats: {
      totalEvents,
      publishedEvents,
      draftEvents,
      cancelledEvents,
      completedEvents,
      upcomingEvents,
      totalRegistrations: regStats.totalRegistrations,
      confirmedRegistrations: regStats.confirmedRegistrations,
      checkedInCount: regStats.checkedInCount,
      pendingAttendance,
      attendancePercentage,
    },
    recentEvents: recentEvents.map((item) =>
      formatPublicEvent(item, { includeOrganizerPrivate: true }),
    ),
  };
};

export const listPublicEvents = async (query) => {
  const filter = { status: 'Published' };

  if (query.category) {
    filter.category = query.category;
  }
  if (query.mode) {
    filter.eventMode = query.mode;
  }
  if (query.date) {
    const startOfDay = new Date(query.date);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
    filter.startDate = { $gte: startOfDay, $lt: endOfDay };
  } else if (query.from || query.to) {
    filter.startDate = {};
    if (query.from) filter.startDate.$gte = new Date(query.from);
    if (query.to) {
      const toDate = new Date(query.to);
      toDate.setUTCHours(23, 59, 59, 999);
      filter.startDate.$lte = toDate;
    }
  }

  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { title: safeRegex },
      { shortDescription: safeRegex },
      { description: safeRegex },
      { venue: safeRegex },
      { tags: safeRegex },
    ];
  }

  const sortMap = {
    upcoming: { startDate: 1 },
    recent: { createdAt: -1 },
    deadline: { registrationDeadline: 1 },
    popular: { registeredCount: -1, startDate: 1 },
  };
  const sort = sortMap[query.sort] || sortMap.upcoming;
  const page = query.page || 1;
  const limit = query.limit || 9;
  const skip = (page - 1) * limit;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('organizer', 'fullName college')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  return {
    events: events.map((item) => formatPublicEvent(item)),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getEventByIdentifier = async (identifier, requester = null) => {
  const isObjectId = OBJECT_ID_PATTERN.test(identifier);
  const event = isObjectId
    ? await Event.findById(identifier).populate('organizer', 'fullName college')
    : await Event.findOne({ slug: identifier.toLowerCase() }).populate(
        'organizer',
        'fullName college',
      );

  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  const isOwnerOrAdmin =
    Boolean(requester) &&
    (requester.role === 'admin' ||
      (requester.role === 'organizer' &&
        event.organizer?._id?.toString?.() === requester.id));

  if (event.status !== 'Published' && event.status !== 'Completed' && event.status !== 'Cancelled' && !isOwnerOrAdmin) {
    throw new ApiError(404, 'Event not found.');
  }

  let myRegistration = null;
  let isConfirmedStudent = false;
  if (requester?.role === 'student') {
    const reg = await Registration.findOne({
      student: requester.id,
      event: event._id,
    }).lean();

    if (reg) {
      isConfirmedStudent = reg.registrationStatus === 'Confirmed';
      myRegistration = {
        id: reg._id.toString(),
        registrationNumber: reg.registrationNumber,
        registrationStatus: reg.registrationStatus,
        attendanceStatus: reg.attendanceStatus,
        registeredAt: reg.registeredAt,
        cancelledAt: reg.cancelledAt,
        checkedInAt: reg.checkedInAt,
      };
    }
  }

  return {
    event: formatPublicEvent(event, {
      includeOrganizerPrivate: isOwnerOrAdmin,
      isConfirmedStudent,
    }),
    isOwner: isOwnerOrAdmin,
    myRegistration,
  };
};

export const updateEvent = async (eventId, user, updates) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  assertOrganizerOrAdminOwnership(event, user);

  if (event.status === 'Cancelled' || event.status === 'Completed') {
    throw new ApiError(400, `Cannot edit an event that is already ${event.status}.`);
  }

  const attendanceCount = await Registration.countDocuments({
    event: event._id,
    attendanceStatus: 'Checked In',
  });

  if (attendanceCount > 0) {
    const lockedFields = ['startDate', 'endDate', 'eventMode', 'venue'];
    const attemptedLocked = lockedFields.filter((f) => f in updates);
    if (attemptedLocked.length > 0) {
      throw new ApiError(
        409,
        `Cannot modify ${attemptedLocked.join(', ')} after attendance check-ins have begun.`,
      );
    }
  }

  if ('capacity' in updates) {
    const activeCount = await Registration.countDocuments({
      event: event._id,
      registrationStatus: 'Confirmed',
    });
    const floor = Math.max(activeCount, event.registeredCount);
    if (updates.capacity < floor) {
      throw new ApiError(
        400,
        `Capacity cannot be reduced below current active registrations (${floor}).`,
      );
    }
  }

  const nextStart = updates.startDate || event.startDate;
  const nextEnd = updates.endDate || event.endDate;
  const nextDeadline = updates.registrationDeadline || event.registrationDeadline;

  if (nextEnd <= nextStart) {
    throw new ApiError(400, 'End date must be after start date.');
  }
  if (nextDeadline > nextStart) {
    throw new ApiError(400, 'Registration deadline cannot be after event start date.');
  }

  const nextMode = updates.eventMode || event.eventMode;
  const nextVenue = 'venue' in updates ? updates.venue : event.venue;
  const nextMeetingUrl =
    'onlineMeetingUrl' in updates ? updates.onlineMeetingUrl : event.onlineMeetingUrl;

  if ((nextMode === 'Offline' || nextMode === 'Hybrid') && !nextVenue?.trim()) {
    throw new ApiError(400, `Venue is required for ${nextMode} events.`);
  }
  if (nextMode === 'Online' && !nextVenue?.trim() && !nextMeetingUrl?.trim()) {
    throw new ApiError(400, 'Provide an HTTPS meeting link or platform location for Online events.');
  }

  if ('title' in updates && updates.title !== event.title) {
    event.slug = await generateUniqueEventSlug(updates.title, event._id);
  }

  for (const [key, value] of Object.entries(updates)) {
    event[key] = value;
  }

  const materialFields = [
    'title',
    'startDate',
    'endDate',
    'venue',
    'eventMode',
    'onlineMeetingUrl',
    'registrationDeadline',
  ];
  const hasMaterialChange = materialFields.some((field) => field in updates);

  await event.save();
  await event.populate('organizer', 'fullName college');

  if (event.status === 'Published' && hasMaterialChange) {
    emitLifecycleEvent(LIFECYCLE_EVENTS.EVENT_UPDATED, {
      eventId: event._id.toString(),
      slug: event.slug,
      title: event.title,
      updatedFields: materialFields.filter((field) => field in updates),
      updatedAt: event.updatedAt?.toISOString?.() || new Date().toISOString(),
    });
  }

  return formatPublicEvent(event, { includeOrganizerPrivate: true });
};

export const publishEvent = async (eventId, user) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  assertOrganizerOrAdminOwnership(event, user);

  if (event.status !== 'Draft') {
    throw new ApiError(400, `Only Draft events can be published (current status: ${event.status}).`);
  }

  const now = new Date();
  if (event.endDate <= now) {
    throw new ApiError(400, 'Cannot publish an event whose end date has already passed.');
  }
  if (event.startDate <= now) {
    throw new ApiError(400, 'Cannot publish an event that has already started.');
  }
  if (event.registrationDeadline <= now) {
    throw new ApiError(400, 'Update the registration deadline to a future date before publishing.');
  }
  if (!event.title || !event.description || !event.category) {
    throw new ApiError(400, 'Complete all required event details before publishing.');
  }

  event.status = 'Published';
  await event.save();
  await event.populate('organizer', 'fullName college');

  emitLifecycleEvent(LIFECYCLE_EVENTS.EVENT_PUBLISHED, {
    eventId: event._id.toString(),
    title: event.title,
    organizerId: user.id,
  });

  return formatPublicEvent(event, { includeOrganizerPrivate: true });
};

export const unpublishEvent = async (eventId, user) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  assertOrganizerOrAdminOwnership(event, user);

  if (event.status !== 'Published') {
    throw new ApiError(400, 'Only Published events can be moved back to Draft.');
  }

  if (event.startDate <= new Date()) {
    throw new ApiError(400, 'Cannot unpublish an event that has already started.');
  }

  const activeRegistrations = await Registration.countDocuments({
    event: event._id,
    registrationStatus: 'Confirmed',
  });
  if (activeRegistrations > 0) {
    throw new ApiError(
      409,
      'Cannot unpublish an event with active student registrations. Cancel the event instead to preserve records.',
    );
  }

  event.status = 'Draft';
  await event.save();
  await event.populate('organizer', 'fullName college');
  return formatPublicEvent(event, { includeOrganizerPrivate: true });
};

export const cancelEvent = async (eventId, user, reason = '') => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  assertOrganizerOrAdminOwnership(event, user);

  if (event.status === 'Cancelled') {
    throw new ApiError(400, 'Event is already cancelled.');
  }
  if (event.status === 'Completed') {
    throw new ApiError(400, 'Cannot cancel a completed event.');
  }

  event.status = 'Cancelled';
  event.cancelledReason = reason || '';
  await event.save();
  await event.populate('organizer', 'fullName college');

  emitLifecycleEvent(LIFECYCLE_EVENTS.EVENT_CANCELLED, {
    eventId: event._id.toString(),
    title: event.title,
    organizerId: user.id,
    reason: event.cancelledReason,
  });

  return formatPublicEvent(event, { includeOrganizerPrivate: true });
};

export const deleteDraftEvent = async (eventId, user) => {
  const event = await Event.findById(eventId).select('+bannerImagePublicId');
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  assertOrganizerOrAdminOwnership(event, user);

  if (event.status !== 'Draft') {
    throw new ApiError(
      400,
      'Only Draft events can be deleted. Cancel published events instead to preserve registration history.',
    );
  }

  const registrationCount = await Registration.countDocuments({ event: event._id });
  if (registrationCount > 0 || event.registeredCount > 0) {
    throw new ApiError(
      409,
      'Cannot delete an event that has registration records. Cancel it instead.',
    );
  }

  const bannerPublicId = event.bannerImagePublicId;
  await Event.deleteOne({ _id: event._id });
  return { deletedEventId: event._id.toString(), bannerPublicId };
};

export const updateEventBanner = async (eventId, user, fileBuffer) => {
  const event = await Event.findById(eventId).select('+bannerImagePublicId');
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  assertOrganizerOrAdminOwnership(event, user);

  if (event.status === 'Cancelled' || event.status === 'Completed') {
    throw new ApiError(400, `Cannot change the banner of a ${event.status} event.`);
  }

  const previousPublicId = event.bannerImagePublicId;
  const uploaded = await uploadEventBanner(fileBuffer, event._id.toString());

  event.bannerImage = uploaded.url;
  event.bannerImagePublicId = uploaded.publicId;
  await event.save();

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await deleteCloudinaryAsset(previousPublicId);
  }

  await event.populate('organizer', 'fullName college');
  return formatPublicEvent(event, { includeOrganizerPrivate: true });
};

export const removeEventBanner = async (eventId, user) => {
  const event = await Event.findById(eventId).select('+bannerImagePublicId');
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  assertOrganizerOrAdminOwnership(event, user);

  const previousPublicId = event.bannerImagePublicId;
  if (previousPublicId) {
    await deleteCloudinaryAsset(previousPublicId);
  }

  event.bannerImage = null;
  event.bannerImagePublicId = null;
  await event.save();
  await event.populate('organizer', 'fullName college');
  return formatPublicEvent(event, { includeOrganizerPrivate: true });
};
