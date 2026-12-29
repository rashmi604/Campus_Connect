import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { LIFECYCLE_EVENTS, onLifecycleEvent } from '../utils/eventLifecycleHooks.js';
import {
  createBulkNotificationsSafe,
  createNotificationSafe,
} from './notificationService.js';

let listenersRegistered = false;

const safeRun = (label, handler) => async (payload) => {
  try {
    await handler(payload);
  } catch (error) {
    if (!env.isTest) {
      console.error(`[CampusConnect] Notification listener (${label}) failed:`, error.message);
    }
  }
};

export const handleRegistrationConfirmed = async ({ registrationId, eventId, studentId }) => {
  const event = await Event.findById(eventId).select('title slug organizer').lean();
  if (!event) return;

  await createNotificationSafe({
    recipient: studentId,
    type: 'Event Registration',
    title: 'Registration Confirmed',
    message: `Your seat for "${event.title}" is confirmed. Open My Events to view your QR ticket.`,
    actionUrl: `/my-events/${registrationId}/ticket`,
    metadata: { eventId, registrationId },
    deduplicationKey: `reg-confirmed-student-${registrationId}`,
  });

  if (event.organizer) {
    await createNotificationSafe({
      recipient: event.organizer,
      type: 'Event Registration',
      title: 'New Event Registration',
      message: `A student confirmed registration for "${event.title}".`,
      actionUrl: `/organizer/events/${eventId}/attendees`,
      metadata: { eventId },
      deduplicationKey: `reg-confirmed-org-${registrationId}`,
    });
  }
};

export const handleRegistrationCancelled = async ({ registrationId, eventId, studentId }) => {
  const event = await Event.findById(eventId).select('title slug organizer').lean();
  if (!event) return;

  await createNotificationSafe({
    recipient: studentId,
    type: 'Registration Cancellation',
    title: 'Registration Cancelled',
    message: `Your registration for "${event.title}" has been cancelled and your seat was released.`,
    actionUrl: '/events',
    metadata: { eventId, registrationId },
    deduplicationKey: `reg-cancelled-student-${registrationId}`,
  });

  if (event.organizer) {
    await createNotificationSafe({
      recipient: event.organizer,
      type: 'Registration Cancellation',
      title: 'Registration Cancelled',
      message: `A student cancelled their registration for "${event.title}".`,
      actionUrl: `/organizer/events/${eventId}/attendees`,
      metadata: { eventId },
      deduplicationKey: `reg-cancelled-org-${registrationId}`,
    });
  }
};

export const handleEventPublished = async ({ eventId, title, organizerId }) => {
  if (!organizerId) return;
  await createNotificationSafe({
    recipient: organizerId,
    type: 'System Notice',
    title: 'Event Published',
    message: `"${title}" is now live and open for student discovery.`,
    actionUrl: `/organizer/events`,
    metadata: { eventId },
    deduplicationKey: `event-published-${eventId}`,
  });
};

export const handleEventUpdated = async ({ eventId, slug, title, updatedFields = [], updatedAt }) => {
  const confirmed = await Registration.find({
    event: eventId,
    registrationStatus: 'Confirmed',
  })
    .select('student')
    .lean();

  if (confirmed.length === 0) return;

  const summary = updatedFields.length > 0 ? updatedFields.join(', ') : 'event details';
  await createBulkNotificationsSafe(
    confirmed.map((reg) => ({
      recipient: reg.student,
      type: 'Event Update',
      title: 'Event Details Updated',
      message: `"${title}" updated its ${summary}. Please review the latest schedule.`,
      actionUrl: slug ? `/events/${slug}` : '/my-events',
      metadata: { eventId },
      deduplicationKey: `event-updated-${eventId}-${updatedAt || 'v1'}`,
    })),
  );
};

export const handleEventCancelled = async ({ eventId, title, organizerId, reason }) => {
  const confirmed = await Registration.find({
    event: eventId,
    registrationStatus: 'Confirmed',
  })
    .select('student')
    .lean();

  const detail = reason ? ` Reason: ${reason}` : '';

  if (confirmed.length > 0) {
    await createBulkNotificationsSafe(
      confirmed.map((reg) => ({
        recipient: reg.student,
        type: 'Event Cancellation',
        title: 'Event Cancelled',
        message: `"${title}" has been cancelled.${detail}`,
        actionUrl: '/my-events',
        metadata: { eventId },
        deduplicationKey: `event-cancelled-${eventId}`,
      })),
    );
  }

  if (organizerId) {
    await createNotificationSafe({
      recipient: organizerId,
      type: 'Event Cancellation',
      title: 'Event Marked Cancelled',
      message: `"${title}" has been cancelled and registered students were notified.`,
      actionUrl: '/organizer/events',
      metadata: { eventId },
      deduplicationKey: `event-cancelled-org-${eventId}`,
    });
  }
};

export const handleOpportunitySubmitted = async ({ opportunityId, title, organization }) => {
  const admins = await User.find({ role: 'admin', accountStatus: 'active' })
    .select('_id')
    .lean();

  if (admins.length === 0) return;

  await createBulkNotificationsSafe(
    admins.map((admin) => ({
      recipient: admin._id,
      type: 'System Notice',
      title: 'Opportunity Pending Moderation',
      message: `"${title}" from ${organization} is awaiting admin review.`,
      actionUrl: '/admin/opportunities',
      metadata: { opportunityId },
      deduplicationKey: `opp-pending-${opportunityId}`,
    })),
  );
};

export const handleOpportunityModerated = async ({
  opportunityId,
  slug,
  title,
  organization,
  postedBy,
  moderationStatus,
  publicationStatus,
  reason = '',
  isAdminDirectPublish = false,
}) => {
  if (postedBy && !isAdminDirectPublish) {
    const approved = moderationStatus === 'Approved';
    await createNotificationSafe({
      recipient: postedBy,
      type: 'System Notice',
      title: approved ? 'Opportunity Approved' : 'Opportunity Needs Changes',
      message: approved
        ? `Your opportunity "${title}" (${organization}) has been approved.`
        : `Your opportunity "${title}" was rejected.${reason ? ` Reason: ${reason}` : ''}`,
      actionUrl: approved && slug ? `/opportunities/${slug}` : '/organizer/opportunities',
      metadata: { opportunityId, moderationStatus },
      deduplicationKey: `opp-mod-${opportunityId}-${moderationStatus}-${reason || 'ok'}`.slice(0, 200),
    });
  }

  if (moderationStatus === 'Approved' && publicationStatus === 'Published') {
    const students = await User.find({ role: 'student', accountStatus: 'active' })
      .select('_id')
      .lean();
    if (students.length === 0) return;

    await createBulkNotificationsSafe(
      students.map((student) => ({
        recipient: student._id,
        type: 'New Opportunity',
        title: `New Opportunity: ${title}`,
        message: `${organization} just posted a new opportunity on CampusConnect.`,
        actionUrl: slug ? `/opportunities/${slug}` : '/opportunities',
        metadata: { opportunityId },
        deduplicationKey: `opp-published-${opportunityId}`,
      })),
    );
  }
};

export const handleAnnouncementPublished = async ({
  announcementId,
  slug,
  title,
  summary,
  audience,
  priority,
}) => {
  const roleFilter = { accountStatus: 'active' };
  if (audience === 'Students') roleFilter.role = 'student';
  if (audience === 'Organizers') roleFilter.role = 'organizer';

  const recipients = await User.find(roleFilter).select('_id').lean();
  if (recipients.length === 0) return;

  await createBulkNotificationsSafe(
    recipients.map((user) => ({
      recipient: user._id,
      type: 'Announcement',
      title: `${priority === 'Urgent' ? '[Urgent] ' : ''}${title}`,
      message: summary || 'A new campus announcement has been published.',
      actionUrl: slug ? `/announcements/${slug}` : '/announcements',
      metadata: { announcementId, priority, audience },
      deduplicationKey: `announcement-pub-${announcementId}`,
    })),
  );
};

export const registerNotificationListeners = () => {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;

  onLifecycleEvent(
    LIFECYCLE_EVENTS.REGISTRATION_CONFIRMED,
    safeRun('registration.confirmed', handleRegistrationConfirmed),
  );
  onLifecycleEvent(
    LIFECYCLE_EVENTS.REGISTRATION_CANCELLED,
    safeRun('registration.cancelled', handleRegistrationCancelled),
  );
  onLifecycleEvent(
    LIFECYCLE_EVENTS.EVENT_PUBLISHED,
    safeRun('event.published', handleEventPublished),
  );
  onLifecycleEvent(
    LIFECYCLE_EVENTS.EVENT_UPDATED,
    safeRun('event.updated', handleEventUpdated),
  );
  onLifecycleEvent(
    LIFECYCLE_EVENTS.EVENT_CANCELLED,
    safeRun('event.cancelled', handleEventCancelled),
  );
  onLifecycleEvent(
    LIFECYCLE_EVENTS.OPPORTUNITY_SUBMITTED,
    safeRun('opportunity.submitted', handleOpportunitySubmitted),
  );
  onLifecycleEvent(
    LIFECYCLE_EVENTS.OPPORTUNITY_MODERATED,
    safeRun('opportunity.moderated', handleOpportunityModerated),
  );
  onLifecycleEvent(
    LIFECYCLE_EVENTS.ANNOUNCEMENT_PUBLISHED,
    safeRun('announcement.published', handleAnnouncementPublished),
  );
};
