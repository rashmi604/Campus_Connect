import { YEAR_OF_STUDY_OPTIONS } from './authValidation';

export const MAX_BIO_LENGTH = 300;
export const MAX_PROFILE_TAGS = 15;
export const MAX_TAG_LENGTH = 40;
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
export const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const UPCOMING_STUDENT_MODULES = [
  {
    id: 'internships',
    title: 'Internships',
    description: 'Track curated internship openings and external fellowship deadlines.',
    icon: 'Briefcase',
  },
  {
    id: 'notifications',
    title: 'Notifications',
    description: 'Receive timely alerts for registrations, reminders, and event updates.',
    icon: 'Code2',
  },
  {
    id: 'announcements',
    title: 'Announcements',
    description: 'Stay updated with campus-wide notices from verified administrators.',
    icon: 'CalendarDays',
  },
  {
    id: 'bookmarks',
    title: 'Saved Items',
    description: 'Bookmark upcoming opportunities and revisit deadlines quickly.',
    icon: 'Wrench',
  },
];

export const normalizeTag = (value = '') => value.trim().replace(/\s+/g, ' ');

export const hasDuplicateTag = (tags = [], candidate = '') => {
  const key = normalizeTag(candidate).toLowerCase();
  if (!key) return false;
  return tags.some((item) => item.toLowerCase() === key);
};

export const validateHttpsUrl = (value, label) => {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (trimmed.length > 300) return `${label} cannot exceed 300 characters.`;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname || !parsed.hostname.includes('.')) {
      return `${label} must be a valid HTTPS URL (starting with https://).`;
    }
    return '';
  } catch {
    return `${label} must be a valid HTTPS URL (starting with https://).`;
  }
};

export const validateStudentProfileForm = (values) => {
  const errors = {};

  const fullName = (values.fullName || '').trim();
  if (!fullName) errors.fullName = 'Full name is required.';
  else if (fullName.length < 2) errors.fullName = 'Full name must be at least 2 characters.';
  else if (fullName.length > 100) errors.fullName = 'Full name cannot exceed 100 characters.';

  const college = (values.college || '').trim();
  if (!college) errors.college = 'College name is required.';
  else if (college.length < 2) errors.college = 'College name must be at least 2 characters.';
  else if (college.length > 160) errors.college = 'College name cannot exceed 160 characters.';

  const course = (values.course || '').trim();
  if (!course) errors.course = 'Course is required.';
  else if (course.length < 2) errors.course = 'Course must be at least 2 characters.';
  else if (course.length > 120) errors.course = 'Course cannot exceed 120 characters.';

  if (!values.yearOfStudy || !YEAR_OF_STUDY_OPTIONS.includes(values.yearOfStudy)) {
    errors.yearOfStudy = 'Please select a valid year of study.';
  }

  const bio = values.bio || '';
  if (bio.trim().length > MAX_BIO_LENGTH) {
    errors.bio = `Bio cannot exceed ${MAX_BIO_LENGTH} characters.`;
  }

  const linkedinError = validateHttpsUrl(values.linkedinUrl, 'LinkedIn URL');
  if (linkedinError) errors.linkedinUrl = linkedinError;

  const githubError = validateHttpsUrl(values.githubUrl, 'GitHub URL');
  if (githubError) errors.githubUrl = githubError;

  const portfolioError = validateHttpsUrl(values.portfolioUrl, 'Portfolio URL');
  if (portfolioError) errors.portfolioUrl = portfolioError;

  return errors;
};

export const validateAvatarFile = (file) => {
  if (!file) {
    return 'Please select an image file to upload.';
  }
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return 'Only JPEG, PNG, and WebP images are allowed.';
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return 'Profile image must be 5 MB or smaller.';
  }
  return '';
};

export const getInitials = (fullName = 'CampusConnect Student') => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CC';
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
};

export const formatDisplayDate = (value) => {
  if (!value) return 'Not yet updated';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not yet updated';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};
