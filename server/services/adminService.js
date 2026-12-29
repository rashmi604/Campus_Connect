import { Event } from '../models/Event.js';
import { Opportunity } from '../models/Opportunity.js';
import { Registration } from '../models/Registration.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { emitLifecycleEvent, LIFECYCLE_EVENTS } from '../utils/eventLifecycleHooks.js';
import { cancelEvent } from './eventService.js';
import { serializeManagedOpportunity } from './opportunityService.js';
import { recordAuditLog } from './auditService.js';

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const serializeAdminUser = (doc) => ({
  id: doc._id.toString(),
  fullName: doc.fullName,
  email: doc.email,
  role: doc.role,
  college: doc.college || '',
  course: doc.course || '',
  yearOfStudy: doc.yearOfStudy || 'Not Applicable',
  profileImage: doc.profileImage || null,
  accountStatus: doc.accountStatus,
  skillsCount: Array.isArray(doc.skills) ? doc.skills.length : 0,
  interestsCount: Array.isArray(doc.interests) ? doc.interests.length : 0,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

export const listAdminUsers = async (query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 15;
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.accountStatus) filter.accountStatus = query.accountStatus;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { college: regex }];
  }

  const [docs, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return {
    users: docs.map(serializeAdminUser),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getAdminUserDetails = async (userId) => {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const [eventsOrganized, registrationsCount, activeSessions] = await Promise.all([
    Event.countDocuments({ organizer: user._id }),
    Registration.countDocuments({ student: user._id, registrationStatus: 'Confirmed' }),
    Session.countDocuments({
      userId: user._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }),
  ]);

  return {
    ...serializeAdminUser(user),
    bio: user.bio || '',
    skills: Array.isArray(user.skills) ? user.skills : [],
    interests: Array.isArray(user.interests) ? user.interests : [],
    stats: {
      eventsOrganized,
      registrationsCount,
      activeSessions,
    },
  };
};

export const updateAdminUserStatus = async (targetUserId, { accountStatus, reason = '' }, actor, ipAddress) => {
  const target = await User.findById(targetUserId);
  if (!target) {
    throw new ApiError(404, 'User not found.');
  }

  if (target._id.toString() === actor.id && accountStatus === 'suspended') {
    throw new ApiError(400, 'You cannot suspend your own administrator account.');
  }

  if (target.role === 'admin' && accountStatus === 'suspended') {
    const activeAdmins = await User.countDocuments({ role: 'admin', accountStatus: 'active' });
    if (activeAdmins <= 1) {
      throw new ApiError(400, 'Cannot suspend the last active administrator account.');
    }
  }

  const previousStatus = target.accountStatus;
  if (previousStatus === accountStatus) {
    return serializeAdminUser(target);
  }

  target.accountStatus = accountStatus;
  await target.save();

  if (accountStatus === 'suspended') {
    await Session.updateMany(
      { userId: target._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  await recordAuditLog({
    actorId: actor.id,
    action: accountStatus === 'suspended' ? 'user.suspended' : 'user.reactivated',
    targetType: 'User',
    targetId: target._id.toString(),
    reason,
    metadata: { previousStatus, nextStatus: accountStatus, email: target.email },
    ipAddress,
  });

  return serializeAdminUser(target);
};

export const updateAdminUserRole = async (targetUserId, { role, reason = '' }, actor, ipAddress) => {
  const target = await User.findById(targetUserId);
  if (!target) {
    throw new ApiError(404, 'User not found.');
  }

  if (target.role === 'admin') {
    throw new ApiError(403, 'Administrator accounts cannot be modified via role assignment.');
  }

  if (!['student', 'organizer'].includes(role)) {
    throw new ApiError(400, 'Only student or organizer roles can be assigned here.');
  }

  const previousRole = target.role;
  if (previousRole === role) {
    return serializeAdminUser(target);
  }

  target.role = role;
  await target.save();

  // Revoke existing sessions so new role permissions take effect on next authenticated session.
  await Session.updateMany(
    { userId: target._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  await recordAuditLog({
    actorId: actor.id,
    action: 'user.role_updated',
    targetType: 'User',
    targetId: target._id.toString(),
    reason,
    metadata: { previousRole, nextRole: role, email: target.email },
    ipAddress,
  });

  return serializeAdminUser(target);
};

export const listAdminEvents = async (query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 15;
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.category) filter.category = query.category;
  if (query.status) filter.status = query.status;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { venue: regex }, { shortDescription: regex }];
  }

  const [docs, total] = await Promise.all([
    Event.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('organizer', 'fullName email college')
      .lean(),
    Event.countDocuments(filter),
  ]);

  return {
    events: docs.map((doc) => ({
      id: doc._id.toString(),
      title: doc.title,
      slug: doc.slug,
      category: doc.category,
      eventMode: doc.eventMode,
      venue: doc.venue || '',
      startDate: doc.startDate,
      endDate: doc.endDate,
      registrationDeadline: doc.registrationDeadline,
      capacity: doc.capacity,
      registeredCount: doc.registeredCount || 0,
      status: doc.status,
      cancelledReason: doc.cancelledReason || '',
      organizer: doc.organizer
        ? {
            id: doc.organizer._id.toString(),
            fullName: doc.organizer.fullName,
            email: doc.organizer.email,
            college: doc.organizer.college || '',
          }
        : null,
      createdAt: doc.createdAt,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const moderateCancelEvent = async (eventId, reason, adminUser, ipAddress) => {
  const updated = await cancelEvent(eventId, adminUser, reason);

  await recordAuditLog({
    actorId: adminUser.id,
    action: 'event.moderated_cancel',
    targetType: 'Event',
    targetId: eventId,
    reason,
    metadata: { title: updated.title, previousStatus: 'Published/Draft', nextStatus: 'Cancelled' },
    ipAddress,
  });

  return updated;
};

export const listAdminOpportunities = async (query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 15;
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.category) filter.category = query.category;
  if (query.moderationStatus) filter.moderationStatus = query.moderationStatus;
  if (query.publicationStatus) filter.publicationStatus = query.publicationStatus;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { organization: regex }];
  }

  const [docs, total] = await Promise.all([
    Opportunity.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('postedBy', 'fullName email role')
      .lean(),
    Opportunity.countDocuments(filter),
  ]);

  return {
    opportunities: docs.map(serializeManagedOpportunity),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const moderateOpportunity = async (opportunityId, payload, adminUser, ipAddress) => {
  const opportunity = await Opportunity.findById(opportunityId);
  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found.');
  }

  const previousModeration = opportunity.moderationStatus;
  const previousPublication = opportunity.publicationStatus;

  if (payload.moderationStatus) {
    opportunity.moderationStatus = payload.moderationStatus;
    opportunity.moderatedBy = adminUser.id;
    opportunity.moderatedAt = new Date();
    opportunity.moderationReason = payload.reason || '';

    if (payload.moderationStatus === 'Approved' && opportunity.publicationStatus === 'Draft') {
      opportunity.publicationStatus = payload.publicationStatus || 'Published';
    }
    if (payload.moderationStatus === 'Rejected') {
      opportunity.publicationStatus = 'Draft';
    }
  }

  if (payload.publicationStatus) {
    opportunity.publicationStatus = payload.publicationStatus;
  }

  if (typeof payload.featured === 'boolean') {
    opportunity.featured = payload.featured;
  }

  await opportunity.save();
  await opportunity.populate('postedBy', 'fullName email role');

  const action =
    payload.moderationStatus === 'Approved'
      ? 'opportunity.approved'
      : payload.moderationStatus === 'Rejected'
        ? 'opportunity.rejected'
        : 'opportunity.updated';

  await recordAuditLog({
    actorId: adminUser.id,
    action,
    targetType: 'Opportunity',
    targetId: opportunity._id.toString(),
    reason: payload.reason || '',
    metadata: {
      title: opportunity.title,
      previousModeration,
      nextModeration: opportunity.moderationStatus,
      previousPublication,
      nextPublication: opportunity.publicationStatus,
    },
    ipAddress,
  });

  if (payload.moderationStatus) {
    emitLifecycleEvent(LIFECYCLE_EVENTS.OPPORTUNITY_MODERATED, {
      opportunityId: opportunity._id.toString(),
      slug: opportunity.slug,
      title: opportunity.title,
      organization: opportunity.organization,
      postedBy: opportunity.postedBy?._id?.toString?.() || null,
      moderationStatus: opportunity.moderationStatus,
      publicationStatus: opportunity.publicationStatus,
      reason: opportunity.moderationReason,
    });
  }

  return serializeManagedOpportunity(opportunity);
};
