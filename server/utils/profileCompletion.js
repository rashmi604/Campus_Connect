const PROFILE_COMPLETION_FIELDS = Object.freeze([
  {
    key: 'fullName',
    label: 'Full Name',
    weight: 10,
    suggestion: 'Add your full name.',
    isComplete: (user) => Boolean(user?.fullName?.trim()),
  },
  {
    key: 'college',
    label: 'College',
    weight: 10,
    suggestion: 'Add your college or university.',
    isComplete: (user) => Boolean(user?.college?.trim()),
  },
  {
    key: 'course',
    label: 'Course',
    weight: 10,
    suggestion: 'Specify your current course or program.',
    isComplete: (user) => Boolean(user?.course?.trim()),
  },
  {
    key: 'yearOfStudy',
    label: 'Year of Study',
    weight: 5,
    suggestion: 'Select your current year of study.',
    isComplete: (user) =>
      Boolean(user?.yearOfStudy?.trim()) && user.yearOfStudy !== 'Not Applicable',
  },
  {
    key: 'bio',
    label: 'Bio',
    weight: 15,
    suggestion: 'Write a short bio to introduce yourself.',
    isComplete: (user) => Boolean(user?.bio?.trim()),
  },
  {
    key: 'profileImage',
    label: 'Profile Picture',
    weight: 10,
    suggestion: 'Upload a profile picture.',
    isComplete: (user) => Boolean(user?.profileImage?.trim()),
  },
  {
    key: 'skills',
    label: 'Skills',
    weight: 15,
    suggestion: 'Add your skills to improve your profile.',
    isComplete: (user) => Array.isArray(user?.skills) && user.skills.length > 0,
  },
  {
    key: 'interests',
    label: 'Interests',
    weight: 10,
    suggestion: 'Add your interests to personalize upcoming recommendations.',
    isComplete: (user) => Array.isArray(user?.interests) && user.interests.length > 0,
  },
  {
    key: 'linkedinUrl',
    label: 'LinkedIn',
    weight: 8,
    suggestion: 'Add your LinkedIn profile link.',
    isComplete: (user) => Boolean(user?.linkedinUrl?.trim()),
  },
  {
    key: 'githubUrl',
    label: 'GitHub',
    weight: 7,
    suggestion: 'Add your GitHub profile link.',
    isComplete: (user) => Boolean(user?.githubUrl?.trim()),
  },
]);

export const calculateProfileCompletion = (user) => {
  const completedFields = [];
  const missingFields = [];
  let earnedWeight = 0;
  let totalWeight = 0;

  for (const field of PROFILE_COMPLETION_FIELDS) {
    totalWeight += field.weight;
    if (field.isComplete(user)) {
      earnedWeight += field.weight;
      completedFields.push({
        key: field.key,
        label: field.label,
        weight: field.weight,
      });
    } else {
      missingFields.push({
        key: field.key,
        label: field.label,
        weight: field.weight,
        suggestion: field.suggestion,
      });
    }
  }

  const completionPercentage =
    totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

  const missingKeys = new Set(missingFields.map((item) => item.key));
  const suggestions = [];

  if (missingKeys.has('skills')) {
    suggestions.push('Add your skills to improve your profile.');
  }
  if (missingKeys.has('profileImage')) {
    suggestions.push('Upload a profile picture.');
  }
  if (missingKeys.has('bio')) {
    suggestions.push('Write a short bio to introduce yourself.');
  }
  if (missingKeys.has('linkedinUrl') || missingKeys.has('githubUrl')) {
    suggestions.push('Complete your professional links.');
  }
  if (missingKeys.has('interests')) {
    suggestions.push('Add your campus and career interests.');
  }
  if (
    missingKeys.has('college') ||
    missingKeys.has('course') ||
    missingKeys.has('yearOfStudy') ||
    missingKeys.has('fullName')
  ) {
    suggestions.push('Complete your core academic details.');
  }

  return {
    completionPercentage,
    completedFields,
    missingFields,
    suggestions,
  };
};
