import { Announcement } from '../models/Announcement.js';
import { Notification } from '../models/Notification.js';
import { Opportunity } from '../models/Opportunity.js';
import { Registration } from '../models/Registration.js';
import { SavedOpportunity } from '../models/SavedOpportunity.js';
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
  const now = new Date();

  const [
    savedOpportunitiesCount,
    unreadNotificationsCount,
    confirmedRegs,
    recentAnnouncements,
    recommendedOpportunities,
  ] = await Promise.all([
    SavedOpportunity.countDocuments({ student: user._id }),
    Notification.countDocuments({ recipient: user._id, readAt: null }),
    Registration.find({ student: user._id, registrationStatus: 'Confirmed' })
      .populate({
        path: 'event',
        match: { status: 'Published', startDate: { $gt: now } },
        select: 'title slug category startDate venue eventMode',
      })
      .sort({ registeredAt: -1 })
      .limit(10)
      .lean(),
    Announcement.find({
      status: 'Published',
      audience: { $in: ['All', 'Students'] },
      $and: [
        { $or: [{ publishedAt: null }, { publishedAt: { $lte: now } }] },
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
      ],
    })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(3)
      .select('title slug summary category priority publishedAt createdAt')
      .lean(),
    Opportunity.find({
      moderationStatus: 'Approved',
      publicationStatus: 'Published',
      applicationDeadline: { $gte: now },
    })
      .sort({ featured: -1, applicationDeadline: 1 })
      .limit(3)
      .select('title slug organization category mode applicationDeadline')
      .lean(),
  ]);

  const upcomingEvents = confirmedRegs
    .filter((reg) => reg.event)
    .slice(0, 3)
    .map((reg) => ({
      registrationId: reg._id.toString(),
      registrationNumber: reg.registrationNumber,
      event: {
        id: reg.event._id.toString(),
        title: reg.event.title,
        slug: reg.event.slug,
        category: reg.event.category,
        startDate: reg.event.startDate,
        venue: reg.event.venue || '',
        eventMode: reg.event.eventMode,
      },
    }));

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
      savedOpportunitiesCount,
      upcomingEventsCount: confirmedRegs.filter((reg) => reg.event).length,
      unreadNotificationsCount,
      accountStatus: safeUser.accountStatus,
      createdAt: safeUser.createdAt,
      profileUpdatedAt: safeUser.profileUpdatedAt,
    },
    upcomingEvents,
    recentAnnouncements: recentAnnouncements.map((a) => ({
      id: a._id.toString(),
      title: a.title,
      slug: a.slug,
      summary: a.summary || '',
      category: a.category,
      priority: a.priority,
      publishedAt: a.publishedAt || a.createdAt,
    })),
    recommendedOpportunities: recommendedOpportunities.map((o) => ({
      id: o._id.toString(),
      title: o.title,
      slug: o.slug,
      organization: o.organization,
      category: o.category,
      mode: o.mode,
      applicationDeadline: o.applicationDeadline,
    })),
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
