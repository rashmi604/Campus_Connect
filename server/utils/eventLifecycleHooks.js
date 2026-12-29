import { EventEmitter } from 'node:events';

// Internal lifecycle bus enabling future modules (e.g., Notifications) to subscribe
// cleanly without coupling notification logic into event/registration services.
const lifecycleBus = new EventEmitter();
lifecycleBus.setMaxListeners(20);

export const LIFECYCLE_EVENTS = Object.freeze({
  EVENT_PUBLISHED: 'event.published',
  EVENT_UPDATED: 'event.updated',
  EVENT_CANCELLED: 'event.cancelled',
  REGISTRATION_CONFIRMED: 'registration.confirmed',
  REGISTRATION_CANCELLED: 'registration.cancelled',
  ATTENDANCE_CHECKED_IN: 'attendance.checked_in',
  OPPORTUNITY_SUBMITTED: 'opportunity.submitted',
  OPPORTUNITY_MODERATED: 'opportunity.moderated',
  ANNOUNCEMENT_PUBLISHED: 'announcement.published',
});

export const emitLifecycleEvent = (eventName, payload) => {
  try {
    lifecycleBus.emit(eventName, payload);
  } catch {
    // Subscribers must never break primary event/registration transactions.
  }
};

export const onLifecycleEvent = (eventName, handler) => {
  lifecycleBus.on(eventName, handler);
  return () => lifecycleBus.off(eventName, handler);
};
