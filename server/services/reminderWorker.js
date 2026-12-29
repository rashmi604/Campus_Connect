import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { env } from '../config/env.js';
import { createBulkNotificationsSafe } from './notificationService.js';

const HOUR_MS = 60 * 60 * 1000;
const SCHEDULER_INTERVAL_MS = 10 * 60 * 1000;

let schedulerTimer = null;

const REMINDER_WINDOWS = [
  {
    key: '24h',
    label: '24 hours',
    minOffsetMs: 23 * HOUR_MS,
    maxOffsetMs: 24 * HOUR_MS,
  },
  {
    key: '1h',
    label: '1 hour',
    minOffsetMs: 0,
    maxOffsetMs: HOUR_MS,
  },
];

// Database-backed idempotent worker: safe across restarts and multi-instance deployments
// because Notification enforces a unique partial index on (recipient, deduplicationKey).
export const processDueEventReminders = async (now = new Date()) => {
  if (mongoose.connection.readyState !== 1) {
    return { sent: 0, skipped: true };
  }

  let totalInserted = 0;

  for (const windowDef of REMINDER_WINDOWS) {
    const windowStart = new Date(now.getTime() + windowDef.minOffsetMs);
    const windowEnd = new Date(now.getTime() + windowDef.maxOffsetMs);

    const events = await Event.find({
      status: 'Published',
      startDate: { $gt: windowStart, $lte: windowEnd },
    })
      .select('_id title slug startDate venue eventMode')
      .lean();

    if (events.length === 0) continue;

    for (const event of events) {
      const confirmedRegistrations = await Registration.find({
        event: event._id,
        registrationStatus: 'Confirmed',
      })
        .select('_id student')
        .lean();

      if (confirmedRegistrations.length === 0) continue;

      const locationText = event.venue ? ` at ${event.venue}` : ` (${event.eventMode})`;
      const { inserted } = await createBulkNotificationsSafe(
        confirmedRegistrations.map((reg) => ({
          recipient: reg.student,
          type: 'Event Reminder',
          title: `Reminder: ${event.title} starts in ~${windowDef.label}`,
          message: `Your registered event "${event.title}" begins soon${locationText}. Keep your QR ticket ready.`,
          actionUrl: `/my-events/${reg._id.toString()}/ticket`,
          metadata: { eventId: event._id.toString(), reminderWindow: windowDef.key },
          deduplicationKey: `reminder-${windowDef.key}-${event._id.toString()}-${reg._id.toString()}`,
        })),
      );

      totalInserted += inserted;
    }
  }

  return { sent: totalInserted, skipped: false };
};

export const startReminderScheduler = () => {
  if (env.isTest || schedulerTimer) {
    return;
  }

  // Run an initial check shortly after boot, then repeat every 10 minutes.
  const runTick = async () => {
    try {
      await processDueEventReminders();
    } catch (error) {
      console.error('[CampusConnect] Reminder worker tick failed:', error.message);
    }
  };

  setTimeout(runTick, 15_000).unref();
  schedulerTimer = setInterval(runTick, SCHEDULER_INTERVAL_MS);
  schedulerTimer.unref();
};

export const stopReminderScheduler = () => {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
};
