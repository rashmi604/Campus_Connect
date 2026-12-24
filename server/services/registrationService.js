import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { ApiError } from '../utils/ApiError.js';
import { emitLifecycleEvent, LIFECYCLE_EVENTS } from '../utils/eventLifecycleHooks.js';
import {
  createTicketCredential,
  generateRegistrationNumber,
  verifyDerivedTicketHash,
} from './ticketService.js';

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const rollbackSeat = async (eventId) => {
  await Event.updateOne(
    { _id: eventId, registeredCount: { $gt: 0 } },
    { $inc: { registeredCount: -1 } },
  );
};

const diagnoseRegistrationRejection = async (eventId, now) => {
  const event = await Event.findById(eventId).lean();
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }
  if (event.status !== 'Published') {
    throw new ApiError(400, `Registration is unavailable because this event is ${event.status}.`);
  }
  if (new Date(event.startDate) <= now) {
    throw new ApiError(400, 'Registration is closed because this event has already started.');
  }
  if (new Date(event.registrationDeadline) <= now) {
    throw new ApiError(400, 'The registration deadline for this event has passed.');
  }
  if ((event.registeredCount || 0) >= event.capacity) {
    throw new ApiError(409, 'This event has reached maximum capacity.');
  }
  throw new ApiError(409, 'Unable to reserve a seat right now. Please try again.');
};

const formatRegistrationItem = (reg) => {
  const eventDoc = reg.event && typeof reg.event === 'object' ? reg.event : null;
  return {
    id: reg._id.toString(),
    registrationNumber: reg.registrationNumber,
    registrationStatus: reg.registrationStatus,
    attendanceStatus: reg.attendanceStatus,
    registeredAt: reg.registeredAt,
    cancelledAt: reg.cancelledAt,
    checkedInAt: reg.checkedInAt,
    event: eventDoc
      ? {
          id: eventDoc._id.toString(),
          title: eventDoc.title,
          slug: eventDoc.slug,
          category: eventDoc.category,
          bannerImage: eventDoc.bannerImage || null,
          venue: eventDoc.venue || '',
          eventMode: eventDoc.eventMode,
          startDate: eventDoc.startDate,
          endDate: eventDoc.endDate,
          registrationDeadline: eventDoc.registrationDeadline,
          status: eventDoc.status,
          capacity: eventDoc.capacity,
          registeredCount: eventDoc.registeredCount || 0,
        }
      : null,
  };
};

export const registerStudentForEvent = async (studentId, eventId) => {
  const now = new Date();

  // Atomically reserve a single seat before writing the registration record.
  const reservedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'Published',
      registrationDeadline: { $gt: now },
      startDate: { $gt: now },
      $expr: { $lt: ['$registeredCount', '$capacity'] },
    },
    { $inc: { registeredCount: 1 } },
    { returnDocument: 'after' },
  );

  if (!reservedEvent) {
    await diagnoseRegistrationRejection(eventId, now);
  }

  let registration;
  let ticketCode;

  try {
    const existing = await Registration.findOne({
      student: studentId,
      event: eventId,
    }).select('+ticketVersion +ticketTokenHash');

    if (existing) {
      if (existing.registrationStatus === 'Confirmed') {
        throw new ApiError(409, 'You are already registered for this event.');
      }

      const nextVersion = (existing.ticketVersion || 1) + 1;
      const credential = createTicketCredential(existing._id, nextVersion);
      ticketCode = credential.ticketCode;

      const reactivated = await Registration.findOneAndUpdate(
        {
          _id: existing._id,
          registrationStatus: 'Cancelled',
        },
        {
          $set: {
            registrationStatus: 'Confirmed',
            attendanceStatus: 'Not Checked In',
            cancelledAt: null,
            checkedInAt: null,
            checkedInBy: null,
            registeredAt: now,
            ticketVersion: nextVersion,
            ticketTokenHash: credential.ticketTokenHash,
          },
        },
        { returnDocument: 'after' },
      );

      if (!reactivated) {
        throw new ApiError(409, 'You are already registered for this event.');
      }
      registration = reactivated;
    } else {
      const registrationId = new mongoose.Types.ObjectId();
      const credential = createTicketCredential(registrationId, 1);
      ticketCode = credential.ticketCode;

      registration = await Registration.create({
        _id: registrationId,
        student: studentId,
        event: eventId,
        registrationNumber: generateRegistrationNumber(),
        registrationStatus: 'Confirmed',
        attendanceStatus: 'Not Checked In',
        ticketVersion: 1,
        ticketTokenHash: credential.ticketTokenHash,
        registeredAt: now,
      });
    }
  } catch (error) {
    await rollbackSeat(eventId);
    if (error?.code === 11000) {
      throw new ApiError(409, 'You are already registered for this event.');
    }
    throw error;
  }

  emitLifecycleEvent(LIFECYCLE_EVENTS.REGISTRATION_CONFIRMED, {
    registrationId: registration._id.toString(),
    eventId: reservedEvent._id.toString(),
    studentId,
  });

  return {
    registration: {
      id: registration._id.toString(),
      registrationNumber: registration.registrationNumber,
      registrationStatus: registration.registrationStatus,
      attendanceStatus: registration.attendanceStatus,
      registeredAt: registration.registeredAt,
      eventId: reservedEvent._id.toString(),
      eventTitle: reservedEvent.title,
    },
    ticketCode,
    remainingSeats: Math.max(0, reservedEvent.capacity - reservedEvent.registeredCount),
  };
};

export const cancelStudentRegistration = async (studentId, eventId) => {
  const now = new Date();
  const event = await Event.findById(eventId).lean();
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (event.status === 'Completed') {
    throw new ApiError(400, 'Cannot cancel registration for a completed event.');
  }
  if (new Date(event.startDate) <= now && event.status !== 'Cancelled') {
    throw new ApiError(400, 'Registration cannot be cancelled after the event has started.');
  }

  const existing = await Registration.findOne({ student: studentId, event: eventId }).lean();
  if (!existing) {
    throw new ApiError(404, 'Registration not found for this event.');
  }
  if (existing.registrationStatus === 'Cancelled') {
    throw new ApiError(400, 'This registration has already been cancelled.');
  }
  if (existing.attendanceStatus === 'Checked In') {
    throw new ApiError(400, 'Cannot cancel a registration after checking in.');
  }

  const updated = await Registration.findOneAndUpdate(
    {
      _id: existing._id,
      student: studentId,
      registrationStatus: 'Confirmed',
      attendanceStatus: 'Not Checked In',
    },
    {
      $set: {
        registrationStatus: 'Cancelled',
        cancelledAt: now,
      },
    },
    { returnDocument: 'after' },
  );

  if (!updated) {
    throw new ApiError(400, 'This registration has already been cancelled.');
  }

  await rollbackSeat(eventId);

  emitLifecycleEvent(LIFECYCLE_EVENTS.REGISTRATION_CANCELLED, {
    registrationId: updated._id.toString(),
    eventId: event._id.toString(),
    studentId,
  });

  return {
    registration: {
      id: updated._id.toString(),
      registrationNumber: updated.registrationNumber,
      registrationStatus: updated.registrationStatus,
      attendanceStatus: updated.attendanceStatus,
      cancelledAt: updated.cancelledAt,
    },
  };
};

export const listMyRegistrations = async (studentId, query) => {
  const now = new Date();
  const tab = query.tab || 'upcoming';
  const page = query.page || 1;
  const limit = query.limit || 10;

  const baseFilter = { student: studentId };
  if (tab === 'cancelled') {
    baseFilter.registrationStatus = 'Cancelled';
  } else if (tab === 'upcoming' || tab === 'past') {
    baseFilter.registrationStatus = 'Confirmed';
  }

  const registrations = await Registration.find(baseFilter)
    .populate({
      path: 'event',
      select:
        'title slug category bannerImage venue eventMode startDate endDate registrationDeadline status capacity registeredCount',
    })
    .sort({ registeredAt: -1 });

  let filtered = registrations.filter((reg) => Boolean(reg.event));

  if (tab === 'upcoming') {
    filtered = filtered.filter(
      (reg) =>
        new Date(reg.event.endDate) >= now &&
        reg.event.status !== 'Completed',
    );
  } else if (tab === 'past') {
    filtered = filtered.filter(
      (reg) =>
        new Date(reg.event.endDate) < now ||
        reg.event.status === 'Completed',
    );
  }

  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filtered = filtered.filter(
      (reg) =>
        safeRegex.test(reg.event.title) ||
        safeRegex.test(reg.event.venue || '') ||
        safeRegex.test(reg.event.category || '') ||
        safeRegex.test(reg.registrationNumber || ''),
    );
  }

  const total = filtered.length;
  const startIndex = (page - 1) * limit;
  const pageItems = filtered.slice(startIndex, startIndex + limit).map(formatRegistrationItem);

  return {
    registrations: pageItems,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getRegistrationTicket = async (registrationId, studentId) => {
  const reg = await Registration.findById(registrationId)
    .select('+ticketTokenHash +ticketVersion')
    .populate('event', 'title slug category venue eventMode startDate endDate status bannerImage onlineMeetingUrl')
    .populate('student', 'fullName college course');

  if (!reg) {
    throw new ApiError(404, 'Registration ticket not found.');
  }

  if (reg.student._id.toString() !== studentId) {
    throw new ApiError(403, 'You do not have permission to view this ticket.');
  }

  if (reg.registrationStatus !== 'Confirmed') {
    throw new ApiError(400, 'Tickets are only available for confirmed registrations.');
  }

  const ticketCode = verifyDerivedTicketHash(
    reg._id,
    reg.ticketVersion || 1,
    reg.ticketTokenHash,
  );
  if (!ticketCode) {
    throw new ApiError(
      409,
      'Ticket credential could not be verified. Please reissue your ticket.',
    );
  }

  return {
    ticket: {
      registrationId: reg._id.toString(),
      registrationNumber: reg.registrationNumber,
      registrationStatus: reg.registrationStatus,
      attendanceStatus: reg.attendanceStatus,
      registeredAt: reg.registeredAt,
      checkedInAt: reg.checkedInAt,
      ticketCode,
      studentName: reg.student.fullName,
      studentCollege: reg.student.college || '',
      event: {
        id: reg.event._id.toString(),
        title: reg.event.title,
        slug: reg.event.slug,
        category: reg.event.category,
        venue: reg.event.venue || '',
        eventMode: reg.event.eventMode,
        onlineMeetingUrl: reg.event.onlineMeetingUrl || '',
        startDate: reg.event.startDate,
        endDate: reg.event.endDate,
        status: reg.event.status,
      },
    },
  };
};

export const reissueRegistrationTicket = async (registrationId, studentId) => {
  const reg = await Registration.findById(registrationId)
    .select('+ticketTokenHash +ticketVersion')
    .populate('event', 'title slug category venue eventMode startDate endDate status onlineMeetingUrl')
    .populate('student', 'fullName college');

  if (!reg) {
    throw new ApiError(404, 'Registration not found.');
  }

  if (reg.student._id.toString() !== studentId) {
    throw new ApiError(403, 'You do not have permission to reissue this ticket.');
  }

  if (reg.registrationStatus !== 'Confirmed') {
    throw new ApiError(400, 'Cannot reissue a ticket for a cancelled registration.');
  }

  if (reg.event.status === 'Cancelled' || reg.event.status === 'Completed') {
    throw new ApiError(400, `Cannot reissue a ticket for a ${reg.event.status} event.`);
  }

  if (reg.attendanceStatus === 'Checked In') {
    throw new ApiError(400, 'Cannot reissue a ticket after check-in is complete.');
  }

  const currentVersion = reg.ticketVersion || 1;
  const nextVersion = currentVersion + 1;
  const credential = createTicketCredential(reg._id, nextVersion);

  const updated = await Registration.findOneAndUpdate(
    {
      _id: reg._id,
      student: studentId,
      registrationStatus: 'Confirmed',
      attendanceStatus: 'Not Checked In',
      ticketVersion: currentVersion,
    },
    {
      $set: {
        ticketVersion: nextVersion,
        ticketTokenHash: credential.ticketTokenHash,
      },
    },
    { returnDocument: 'after' },
  );

  if (!updated) {
    throw new ApiError(409, 'Ticket state changed concurrently. Please refresh and try again.');
  }

  return {
    ticket: {
      registrationId: reg._id.toString(),
      registrationNumber: reg.registrationNumber,
      registrationStatus: reg.registrationStatus,
      attendanceStatus: reg.attendanceStatus,
      registeredAt: reg.registeredAt,
      checkedInAt: null,
      ticketCode: credential.ticketCode,
      studentName: reg.student.fullName,
      studentCollege: reg.student.college || '',
      event: {
        id: reg.event._id.toString(),
        title: reg.event.title,
        slug: reg.event.slug,
        category: reg.event.category,
        venue: reg.event.venue || '',
        eventMode: reg.event.eventMode,
        onlineMeetingUrl: reg.event.onlineMeetingUrl || '',
        startDate: reg.event.startDate,
        endDate: reg.event.endDate,
        status: reg.event.status,
      },
    },
  };
};
