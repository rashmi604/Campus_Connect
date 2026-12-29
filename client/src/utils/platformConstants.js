export const OPPORTUNITY_CATEGORIES = [
  'Internship',
  'Hackathon',
  'Workshop',
  'Competition',
  'Scholarship',
  'Training',
  'Other',
];

export const OPPORTUNITY_MODES = ['Online', 'Offline', 'Hybrid'];

export const OPPORTUNITY_TYPES = [
  'Full-Time',
  'Part-Time',
  'Summer',
  'Winter',
  'Remote Fellowship',
  'Campus Program',
  'Competition Entry',
  'Grant',
  'Short Course',
  'Other',
];

export const ANNOUNCEMENT_CATEGORIES = [
  'General',
  'Academic',
  'Events',
  'Opportunities',
  'Maintenance',
  'Policy',
];

export const ANNOUNCEMENT_PRIORITIES = ['Normal', 'Important', 'Urgent'];
export const ANNOUNCEMENT_AUDIENCES = ['All', 'Students', 'Organizers'];

export const NOTIFICATION_TYPES = [
  'Event Registration',
  'Registration Cancellation',
  'Event Update',
  'Event Cancellation',
  'Event Reminder',
  'New Opportunity',
  'Announcement',
  'System Notice',
];

export const PRIORITY_BADGE_STYLES = {
  Normal: 'bg-slate-100 text-slate-700',
  Important: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200',
  Urgent: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
};

export const MODERATION_BADGE_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
};

export const formatShortDate = (value) => {
  if (!value) return 'TBD';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'TBD';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};
