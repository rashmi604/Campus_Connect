export const EVENT_CATEGORIES = [
  'Technical',
  'Hackathon',
  'Workshop',
  'Cultural',
  'Sports',
  'Seminar',
  'Competition',
  'Other',
];

export const EVENT_MODES = ['Offline', 'Online', 'Hybrid'];

export const EVENT_STATUSES = ['Draft', 'Published', 'Cancelled', 'Completed'];

export const EVENT_STATUS_TONES = {
  Draft: 'neutral',
  Published: 'success',
  Cancelled: 'danger',
  Completed: 'brand',
};

export const REGISTRATION_STATUS_TONES = {
  Confirmed: 'success',
  Cancelled: 'danger',
};

export const ATTENDANCE_STATUS_TONES = {
  'Checked In': 'success',
  'Not Checked In': 'warning',
};

export const ALLOWED_BANNER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_BANNER_BYTES = 5 * 1024 * 1024;

export const formatEventDate = (value) => {
  if (!value) return 'TBD';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatEventDateTime = (value) => {
  if (!value) return 'TBD';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const toDateTimeLocalValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const validateBannerFile = (file) => {
  if (!file) return 'Please select a banner image.';
  if (!ALLOWED_BANNER_TYPES.includes(file.type)) {
    return 'Only JPEG, PNG, and WebP images are allowed.';
  }
  if (file.size > MAX_BANNER_BYTES) {
    return 'Banner image must be 5 MB or smaller.';
  }
  return '';
};

const isValidHttpsUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && parsed.hostname.includes('.');
  } catch {
    return false;
  }
};

export const validateEventForm = (values) => {
  const errors = {};

  const title = (values.title || '').trim();
  if (!title || title.length < 3) errors.title = 'Event title must be at least 3 characters.';
  else if (title.length > 140) errors.title = 'Event title cannot exceed 140 characters.';

  const description = (values.description || '').trim();
  if (!description || description.length < 20) {
    errors.description = 'Description must be at least 20 characters.';
  } else if (description.length > 5000) {
    errors.description = 'Description cannot exceed 5000 characters.';
  }

  if (!EVENT_CATEGORIES.includes(values.category)) {
    errors.category = 'Select a valid category.';
  }

  if (!EVENT_MODES.includes(values.eventMode)) {
    errors.eventMode = 'Select a valid event mode.';
  }

  if (
    (values.eventMode === 'Offline' || values.eventMode === 'Hybrid') &&
    !(values.venue || '').trim()
  ) {
    errors.venue = `Venue is required for ${values.eventMode} events.`;
  }

  if (
    values.eventMode === 'Online' &&
    !(values.venue || '').trim() &&
    !(values.onlineMeetingUrl || '').trim()
  ) {
    errors.onlineMeetingUrl = 'Provide an HTTPS meeting link or platform name for Online events.';
  }

  if (values.onlineMeetingUrl?.trim() && !isValidHttpsUrl(values.onlineMeetingUrl.trim())) {
    errors.onlineMeetingUrl = 'Meeting URL must be a valid HTTPS URL.';
  }

  const startMs = Date.parse(values.startDate || '');
  const endMs = Date.parse(values.endDate || '');
  const deadlineMs = Date.parse(values.registrationDeadline || '');

  if (Number.isNaN(startMs)) errors.startDate = 'Start date and time are required.';
  if (Number.isNaN(endMs)) errors.endDate = 'End date and time are required.';
  else if (!Number.isNaN(startMs) && endMs <= startMs) {
    errors.endDate = 'End date must be after start date.';
  }

  if (Number.isNaN(deadlineMs)) {
    errors.registrationDeadline = 'Registration deadline is required.';
  } else if (!Number.isNaN(startMs) && deadlineMs > startMs) {
    errors.registrationDeadline = 'Deadline cannot be after event start date.';
  }

  const cap = Number(values.capacity);
  if (!Number.isInteger(cap) || cap < 1) {
    errors.capacity = 'Capacity must be a positive whole number.';
  } else if (cap > 100000) {
    errors.capacity = 'Capacity cannot exceed 100,000.';
  }

  if (
    values.contactEmail?.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contactEmail.trim())
  ) {
    errors.contactEmail = 'Please enter a valid contact email.';
  }

  return errors;
};

export const getCategoryGradient = (category) => {
  const map = {
    Technical: 'from-slate-900 via-indigo-900 to-indigo-700',
    Hackathon: 'from-indigo-950 via-violet-900 to-indigo-600',
    Workshop: 'from-slate-900 via-blue-900 to-indigo-700',
    Cultural: 'from-purple-950 via-fuchsia-900 to-violet-700',
    Sports: 'from-slate-900 via-emerald-900 to-teal-700',
    Seminar: 'from-navy-950 via-slate-800 to-indigo-900',
    Competition: 'from-indigo-950 via-indigo-800 to-violet-700',
    Other: 'from-slate-900 via-slate-800 to-indigo-900',
  };
  return map[category] || map.Other;
};
