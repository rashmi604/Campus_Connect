import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { ApiError } from '../utils/ApiError.js';
import { buildCsvDocument } from '../utils/csvUtils.js';
import { emitLifecycleEvent, LIFECYCLE_EVENTS } from '../utils/eventLifecycleHooks.js';
import { assertOrganizerOrAdminOwnership } from './eventService.js';
import { hashTicketCode } from './ticketService.js';

const CHECK_IN_OPEN_BEFORE_START_MS = 2 * 60 * 60 * 1000;
const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const loadOwnedEvent = async (eventId, user) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }
  assertOrganizerOrAdminOwnership(event, user);
  return event;
};

export const computeAttendanceStats = async (eventId) => {
  const [totalRegistrations, confirmedRegistrations, cancelledRegistrations, checkedInCount] =
    await Promise.all([
      Registration.countDocuments({ event: eventId }),
      Registration.countDocuments({ event: eventId, registrationStatus: 'Confirmed' }),
      Registration.countDocuments({ event: eventId, registrationStatus: 'Cancelled' }),
      Registration.countDocuments({
        event: eventId,
        registrationStatus: 'Confirmed',
        attendanceStatus: 'Checked In',
      }),
    ]);

  const pendingAttendance = Math.max(0, confirmedRegistrations - checkedInCount);
  const attendancePercentage =
    confirmedRegistrations > 0
      ? Math.round((checkedInCount / confirmedRegistrations) * 100)
      : 0;

  return {
    totalRegistrations,
    confirmedRegistrations,
    cancelledRegistrations,
    checkedInCount,
    pendingAttendance,
    attendancePercentage,
  };
};

export const checkInTicket = async (eventId, organizerUser, rawTicketCode) => {
  const event = await loadOwnedEvent(eventId, organizerUser);

  if (event.status !== 'Published') {
    throw new ApiError(
      400,
      `Check-in is unavailable because this event is ${event.status}.`,
    );
  }

  const now = new Date();
  const windowOpensAt = new Date(new Date(event.startDate).getTime() - CHECK_IN_OPEN_BEFORE_START_MS);
  const windowClosesAt = new Date(event.endDate);

  if (now < windowOpensAt) {
    throw new ApiError(
      400,
      'Check-in has not opened yet. Attendance opens 2 hours before the event starts.',
    );
  }
  if (now > windowClosesAt) {
    throw new ApiError(400, 'The check-in window for this event has closed.');
  }

  const ticketHash = hashTicketCode(rawTicketCode);
  const registration = await Registration.findOne({
    event: event._id,
    ticketTokenHash: ticketHash,
  }).populate('student', 'fullName email college course yearOfStudy');

  if (!registration) {
    throw new ApiError(404, 'Invalid ticket code for this event.');
  }

  if (registration.registrationStatus !== 'Confirmed') {
    throw new ApiError(400, 'Cannot check in a cancelled registration.');
  }

  const checkedIn = await Registration.findOneAndUpdate(
    {
      _id: registration._id,
      event: event._id,
      registrationStatus: 'Confirmed',
      attendanceStatus: 'Not Checked In',
    },
    {
      $set: {
        attendanceStatus: 'Checked In',
        checkedInAt: now,
        checkedInBy: organizerUser.id,
      },
    },
    { returnDocument: 'after' },
  ).populate('student', 'fullName email college course yearOfStudy');

  if (!checkedIn) {
    throw new ApiError(409, 'This ticket has already been checked in.', {
      registrationNumber: registration.registrationNumber,
      checkedInAt: registration.checkedInAt,
      studentName: registration.student?.fullName || '',
    });
  }

  emitLifecycleEvent(LIFECYCLE_EVENTS.ATTENDANCE_CHECKED_IN, {
    eventId: event._id.toString(),
    registrationId: checkedIn._id.toString(),
    studentId: checkedIn.student?._id?.toString?.() || '',
    checkedInBy: organizerUser.id,
  });

  const stats = await computeAttendanceStats(event._id);

  return {
    attendee: {
      id: checkedIn._id.toString(),
      registrationNumber: checkedIn.registrationNumber,
      registrationStatus: checkedIn.registrationStatus,
      attendanceStatus: checkedIn.attendanceStatus,
      checkedInAt: checkedIn.checkedInAt,
      student: {
        fullName: checkedIn.student?.fullName || '',
        email: checkedIn.student?.email || '',
        college: checkedIn.student?.college || '',
        course: checkedIn.student?.course || '',
        yearOfStudy: checkedIn.student?.yearOfStudy || '',
      },
    },
    stats,
  };
};

export const getAttendanceStatsReport = async (eventId, organizerUser) => {
  const event = await loadOwnedEvent(eventId, organizerUser);
  const stats = await computeAttendanceStats(event._id);

  return {
    event: {
      id: event._id.toString(),
      title: event.title,
      slug: event.slug,
      status: event.status,
      startDate: event.startDate,
      endDate: event.endDate,
      capacity: event.capacity,
      venue: event.venue,
      eventMode: event.eventMode,
    },
    stats,
  };
};

export const listEventAttendance = async (eventId, organizerUser, query) => {
  const event = await loadOwnedEvent(eventId, organizerUser);
  const filter = { event: event._id };

  if (query.registrationStatus) {
    filter.registrationStatus = query.registrationStatus;
  }
  if (query.attendanceStatus) {
    filter.attendanceStatus = query.attendanceStatus;
  }

  const page = query.page || 1;
  const limit = query.limit || 25;

  const docs = await Registration.find(filter)
    .populate('student', 'fullName email college course yearOfStudy')
    .sort({ registeredAt: -1 });

  let filtered = docs;
  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filtered = docs.filter(
      (item) =>
        safeRegex.test(item.registrationNumber || '') ||
        safeRegex.test(item.student?.fullName || '') ||
        safeRegex.test(item.student?.email || '') ||
        safeRegex.test(item.student?.college || ''),
    );
  }

  const total = filtered.length;
  const start = (page - 1) * limit;
  const attendees = filtered.slice(start, start + limit).map((item) => ({
    id: item._id.toString(),
    registrationNumber: item.registrationNumber,
    registrationStatus: item.registrationStatus,
    attendanceStatus: item.attendanceStatus,
    registeredAt: item.registeredAt,
    cancelledAt: item.cancelledAt,
    checkedInAt: item.checkedInAt,
    student: {
      fullName: item.student?.fullName || 'Unknown Student',
      email: item.student?.email || '',
      college: item.student?.college || '',
      course: item.student?.course || '',
      yearOfStudy: item.student?.yearOfStudy || '',
    },
  }));

  const stats = await computeAttendanceStats(event._id);

  return {
    event: {
      id: event._id.toString(),
      title: event.title,
      slug: event.slug,
      status: event.status,
      startDate: event.startDate,
      endDate: event.endDate,
      venue: event.venue,
      eventMode: event.eventMode,
      capacity: event.capacity,
    },
    attendees,
    stats,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const exportEventAttendeesCsv = async (eventId, organizerUser) => {
  const event = await loadOwnedEvent(eventId, organizerUser);
  const registrations = await Registration.find({ event: event._id })
    .populate('student', 'fullName email')
    .sort({ registeredAt: 1 });

  const headers = [
    'Student Name',
    'Student Email',
    'Registration Number',
    'Registration Date',
    'Registration Status',
    'Attendance Status',
    'Check-In Time',
  ];

  const rows = registrations.map((item) => [
    item.student?.fullName || '',
    item.student?.email || '',
    item.registrationNumber || '',
    item.registeredAt ? new Date(item.registeredAt).toISOString() : '',
    item.registrationStatus || '',
    item.attendanceStatus || '',
    item.checkedInAt ? new Date(item.checkedInAt).toISOString() : '',
  ]);

  const csvContent = buildCsvDocument(headers, rows);
  const safeSlug = String(event.slug || 'event').replace(/[^a-z0-9-]/gi, '');

  return {
    filename: `campusconnect-${safeSlug}-attendees.csv`,
    csvContent,
  };
};
