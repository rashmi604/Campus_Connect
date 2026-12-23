export const YEAR_OF_STUDY_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
  'Postgraduate',
  'Not Applicable',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const getUtf8ByteLength = (value = '') => {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return value.length;
};

export const validateEmail = (email) => {
  const trimmed = (email || '').trim();
  if (!trimmed) return 'Email address is required.';
  if (trimmed.length > 254) return 'Email address cannot exceed 254 characters.';
  if (!EMAIL_PATTERN.test(trimmed)) return 'Please enter a valid email address.';
  return '';
};

export const validateStrongPassword = (password) => {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (getUtf8ByteLength(password) > 72) return 'Password cannot exceed 72 bytes.';
  if (!/[a-z]/.test(password)) return 'Include at least one lowercase letter.';
  if (!/[A-Z]/.test(password)) return 'Include at least one uppercase letter.';
  if (!/\d/.test(password)) return 'Include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Include at least one special character.';
  return '';
};

export const getPasswordStrength = (password = '') => {
  if (!password) {
    return { score: 0, label: 'None', feedback: '' };
  }

  let score = 0;
  const missing = [];

  if (password.length >= 8) score += 1;
  else missing.push('8+ chars');

  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  else missing.push('upper & lower');

  if (/\d/.test(password)) score += 1;
  else missing.push('number');

  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  else missing.push('symbol');

  const labels = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];
  return {
    score,
    label: labels[score] || 'Weak',
    feedback: missing.length > 0 ? `Add ${missing.join(', ')}` : 'Ready',
  };
};

export const validateLoginForm = ({ email, password }) => {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!password) errors.password = 'Password is required.';
  else if (getUtf8ByteLength(password) > 72) errors.password = 'Password cannot exceed 72 bytes.';

  return errors;
};

export const validateRegisterForm = (values) => {
  const errors = {};

  const name = (values.fullName || '').trim();
  if (!name) errors.fullName = 'Full name is required.';
  else if (name.length < 2) errors.fullName = 'Full name must be at least 2 characters.';
  else if (name.length > 100) errors.fullName = 'Full name cannot exceed 100 characters.';

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  const passwordError = validateStrongPassword(values.password);
  if (passwordError) errors.password = passwordError;

  if (!values.confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  const college = (values.college || '').trim();
  if (!college) errors.college = 'College name is required.';
  else if (college.length < 2) errors.college = 'College name must be at least 2 characters.';

  const course = (values.course || '').trim();
  if (!course) errors.course = 'Course is required.';
  else if (course.length < 2) errors.course = 'Course must be at least 2 characters.';

  if (!values.yearOfStudy || !YEAR_OF_STUDY_OPTIONS.includes(values.yearOfStudy)) {
    errors.yearOfStudy = 'Please select your year of study.';
  }

  if (!values.acceptedTerms) {
    errors.acceptedTerms = 'Please acknowledge the platform terms to continue.';
  }

  return errors;
};

export const validateResetPasswordForm = ({ password, confirmPassword }) => {
  const errors = {};
  const passwordError = validateStrongPassword(password);
  if (passwordError) errors.password = passwordError;

  if (!confirmPassword) errors.confirmPassword = 'Please confirm your new password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';

  return errors;
};
