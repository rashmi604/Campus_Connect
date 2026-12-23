import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateProfileCompletion } from '../utils/profileCompletion.js';
import { deleteProfileAvatar, uploadProfileAvatar } from './profileImageService.js';

const buildProfilePayload = (user) => {
  const safeUser = user.toSafeObject();
  const profileCompletion = calculateProfileCompletion(safeUser);
  return {
    profile: safeUser,
    profileCompletion,
  };
};

export const getStudentProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'Student profile not found.');
  }
  return buildProfilePayload(user);
};

export const updateStudentProfile = async (userId, updates) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const updatableFields = [
    'fullName',
    'college',
    'course',
    'yearOfStudy',
    'bio',
    'skills',
    'interests',
    'linkedinUrl',
    'githubUrl',
    'portfolioUrl',
  ];

  for (const field of updatableFields) {
    if (field in updates) {
      user[field] = updates[field];
    }
  }

  user.profileUpdatedAt = new Date();
  await user.save();

  return buildProfilePayload(user);
};

export const getStudentDashboard = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'Student account not found.');
  }

  const safeUser = user.toSafeObject();
  const profileCompletion = calculateProfileCompletion(safeUser);

  return {
    student: {
      id: safeUser.id,
      fullName: safeUser.fullName,
      email: safeUser.email,
      role: safeUser.role,
      profileImage: safeUser.profileImage,
      college: safeUser.college,
      course: safeUser.course,
      yearOfStudy: safeUser.yearOfStudy,
      bio: safeUser.bio,
      skills: safeUser.skills,
      interests: safeUser.interests,
      linkedinUrl: safeUser.linkedinUrl,
      githubUrl: safeUser.githubUrl,
      portfolioUrl: safeUser.portfolioUrl,
      accountStatus: safeUser.accountStatus,
      createdAt: safeUser.createdAt,
      profileUpdatedAt: safeUser.profileUpdatedAt,
    },
    profileCompletion,
    overview: {
      completionPercentage: profileCompletion.completionPercentage,
      totalSkills: safeUser.skills.length,
      totalInterests: safeUser.interests.length,
      accountStatus: safeUser.accountStatus,
      createdAt: safeUser.createdAt,
      profileUpdatedAt: safeUser.profileUpdatedAt,
    },
  };
};

export const updateStudentAvatar = async (userId, fileBuffer) => {
  const user = await User.findById(userId).select('+profileImagePublicId');
  if (!user) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const previousPublicId = user.profileImagePublicId;
  const uploaded = await uploadProfileAvatar(fileBuffer, user._id.toString());

  user.profileImage = uploaded.url;
  user.profileImagePublicId = uploaded.publicId;
  user.profileUpdatedAt = new Date();
  await user.save();

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await deleteProfileAvatar(previousPublicId);
  }

  return buildProfilePayload(user);
};

export const removeStudentAvatar = async (userId) => {
  const user = await User.findById(userId).select('+profileImagePublicId');
  if (!user) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const previousPublicId = user.profileImagePublicId;
  if (previousPublicId) {
    await deleteProfileAvatar(previousPublicId);
  }

  user.profileImage = null;
  user.profileImagePublicId = null;
  user.profileUpdatedAt = new Date();
  await user.save();

  return buildProfilePayload(user);
};
