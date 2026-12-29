import mongoose from 'mongoose';
import { Opportunity } from '../models/Opportunity.js';
import { SavedOpportunity } from '../models/SavedOpportunity.js';
import { ApiError } from '../utils/ApiError.js';
import { emitLifecycleEvent, LIFECYCLE_EVENTS } from '../utils/eventLifecycleHooks.js';
import { generateUniqueSlug } from '../utils/slugUtils.js';
import { deleteCloudinaryAsset, uploadOpportunityBanner } from './profileImageService.js';

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const serializePublicOpportunity = (doc, { isSaved = false } = {}) => ({
  id: doc._id.toString(),
  title: doc.title,
  slug: doc.slug,
  shortDescription: doc.shortDescription || '',
  description: doc.description,
  category: doc.category,
  organization: doc.organization,
  organizationLogo: doc.organizationLogo || null,
  opportunityType: doc.opportunityType || 'Other',
  location: doc.location || 'Remote',
  mode: doc.mode,
  applicationUrl: doc.applicationUrl,
  applicationDeadline: doc.applicationDeadline,
  startDate: doc.startDate || null,
  endDate: doc.endDate || null,
  eligibility: doc.eligibility || 'Open to all enrolled students',
  requiredSkills: Array.isArray(doc.requiredSkills) ? doc.requiredSkills : [],
  compensation: doc.compensation || '',
  bannerImage: doc.bannerImage || null,
  publicationStatus: doc.publicationStatus,
  featured: Boolean(doc.featured),
  isExpired: doc.applicationDeadline ? new Date(doc.applicationDeadline) < new Date() : false,
  isSaved,
  postedBy:
    doc.postedBy && typeof doc.postedBy === 'object' && doc.postedBy.fullName
      ? { id: doc.postedBy._id.toString(), fullName: doc.postedBy.fullName }
      : undefined,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

export const serializeManagedOpportunity = (doc) => ({
  ...serializePublicOpportunity(doc),
  postedBy:
    doc.postedBy && typeof doc.postedBy === 'object' && doc.postedBy.fullName
      ? {
          id: doc.postedBy._id.toString(),
          fullName: doc.postedBy.fullName,
          email: doc.postedBy.email,
          role: doc.postedBy.role,
        }
      : doc.postedBy?.toString?.() || null,
  moderationStatus: doc.moderationStatus,
  moderationReason: doc.moderationReason || '',
  moderatedAt: doc.moderatedAt || null,
});

export const closeExpiredOpportunities = async () => {
  await Opportunity.updateMany(
    {
      publicationStatus: 'Published',
      applicationDeadline: { $lt: new Date() },
    },
    { $set: { publicationStatus: 'Closed' } },
  );
};

export const listPublicOpportunities = async (query = {}, currentUser = null) => {
  await closeExpiredOpportunities();

  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 12;
  const skip = (page - 1) * limit;
  const now = new Date();

  const filter = {
    moderationStatus: 'Approved',
    publicationStatus: 'Published',
    applicationDeadline: { $gte: now },
  };

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { title: regex },
      { organization: regex },
      { shortDescription: regex },
      { description: regex },
      { requiredSkills: regex },
    ];
  }

  if (query.category) filter.category = query.category;
  if (query.type) filter.opportunityType = query.type;
  if (query.mode) filter.mode = query.mode;
  if (query.location) {
    filter.location = new RegExp(escapeRegex(query.location), 'i');
  }
  if (query.featured === 'true') filter.featured = true;
  if (query.featured === 'false') filter.featured = false;

  if (query.deadline === 'week') {
    filter.applicationDeadline = {
      $gte: now,
      $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    };
  } else if (query.deadline === 'month') {
    filter.applicationDeadline = {
      $gte: now,
      $lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
    };
  }

  let sortSpec = { featured: -1, applicationDeadline: 1 };
  if (query.sort === 'recent') sortSpec = { createdAt: -1 };
  if (query.sort === 'deadline') sortSpec = { applicationDeadline: 1 };

  const [docs, total] = await Promise.all([
    Opportunity.find(filter)
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .populate('postedBy', 'fullName')
      .lean(),
    Opportunity.countDocuments(filter),
  ]);

  let savedSet = new Set();
  if (currentUser?.role === 'student' && docs.length > 0) {
    const savedRows = await SavedOpportunity.find({
      student: currentUser.id,
      opportunity: { $in: docs.map((d) => d._id) },
    })
      .select('opportunity')
      .lean();
    savedSet = new Set(savedRows.map((row) => row.opportunity.toString()));
  }

  return {
    opportunities: docs.map((doc) =>
      serializePublicOpportunity(doc, { isSaved: savedSet.has(doc._id.toString()) }),
    ),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getOpportunityDetails = async (identifier, currentUser = null) => {
  await closeExpiredOpportunities();

  const isId = mongoose.Types.ObjectId.isValid(identifier) && /^[a-fA-F0-9]{24}$/.test(identifier);
  const query = isId ? { _id: identifier } : { slug: String(identifier).toLowerCase() };

  const doc = await Opportunity.findOne(query).populate('postedBy', 'fullName email role').lean();
  if (!doc) {
    throw new ApiError(404, 'Opportunity not found.');
  }

  const isOwner = currentUser && doc.postedBy?._id?.toString() === currentUser.id;
  const isAdmin = currentUser?.role === 'admin';
  const isPubliclyVisible =
    doc.moderationStatus === 'Approved' &&
    (doc.publicationStatus === 'Published' || doc.publicationStatus === 'Closed');

  if (!isPubliclyVisible && !isOwner && !isAdmin) {
    throw new ApiError(404, 'Opportunity not found.');
  }

  let isSaved = false;
  if (currentUser?.role === 'student') {
    const existingSave = await SavedOpportunity.exists({
      student: currentUser.id,
      opportunity: doc._id,
    });
    isSaved = Boolean(existingSave);
  }

  if (isOwner || isAdmin) {
    return { ...serializeManagedOpportunity(doc), isSaved };
  }

  return serializePublicOpportunity(doc, { isSaved });
};

export const listMyOpportunities = async (user, query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 12;
  const skip = (page - 1) * limit;

  const filter = {};
  if (user.role !== 'admin') {
    filter.postedBy = user.id;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { organization: regex }];
  }
  if (query.category) filter.category = query.category;
  if (query.moderationStatus) filter.moderationStatus = query.moderationStatus;
  if (query.publicationStatus) filter.publicationStatus = query.publicationStatus;

  const [docs, total] = await Promise.all([
    Opportunity.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('postedBy', 'fullName email role')
      .lean(),
    Opportunity.countDocuments(filter),
  ]);

  return {
    opportunities: docs.map(serializeManagedOpportunity),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const createOpportunity = async (payload, user) => {
  const slug = await generateUniqueSlug(Opportunity, payload.title, null, 'campus-opportunity');
  const isAdmin = user.role === 'admin';

  const publicationStatus = payload.publicationStatus === 'Published' ? 'Published' : 'Draft';
  const moderationStatus = isAdmin ? 'Approved' : 'Pending';

  const opportunity = await Opportunity.create({
    title: payload.title,
    slug,
    shortDescription: payload.shortDescription || '',
    description: payload.description,
    category: payload.category,
    organization: payload.organization,
    organizationLogo: payload.organizationLogo || null,
    opportunityType: payload.opportunityType || 'Other',
    location: payload.location || (payload.mode === 'Online' ? 'Remote' : ''),
    mode: payload.mode,
    applicationUrl: payload.applicationUrl,
    applicationDeadline: payload.applicationDeadline,
    startDate: payload.startDate ?? null,
    endDate: payload.endDate ?? null,
    eligibility: payload.eligibility || 'Open to all enrolled students',
    requiredSkills: payload.requiredSkills || [],
    compensation: payload.compensation || '',
    postedBy: user.id,
    publicationStatus,
    moderationStatus,
    moderatedBy: isAdmin ? user.id : null,
    moderatedAt: isAdmin ? new Date() : null,
    featured: isAdmin ? Boolean(payload.featured) : false,
  });

  if (!isAdmin) {
    emitLifecycleEvent(LIFECYCLE_EVENTS.OPPORTUNITY_SUBMITTED, {
      opportunityId: opportunity._id.toString(),
      title: opportunity.title,
      organization: opportunity.organization,
      submittedBy: user.id,
    });
  } else if (publicationStatus === 'Published') {
    emitLifecycleEvent(LIFECYCLE_EVENTS.OPPORTUNITY_MODERATED, {
      opportunityId: opportunity._id.toString(),
      slug: opportunity.slug,
      title: opportunity.title,
      organization: opportunity.organization,
      category: opportunity.category,
      requiredSkills: opportunity.requiredSkills,
      postedBy: user.id,
      moderationStatus: 'Approved',
      publicationStatus: 'Published',
      isAdminDirectPublish: true,
    });
  }

  return serializeManagedOpportunity(opportunity);
};

export const updateOpportunity = async (opportunityId, payload, user) => {
  const opportunity = await Opportunity.findById(opportunityId);
  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found.');
  }

  const isAdmin = user.role === 'admin';
  if (!isAdmin && opportunity.postedBy.toString() !== user.id) {
    throw new ApiError(403, 'You are not authorized to modify this opportunity.');
  }

  const allowedFields = [
    'title',
    'shortDescription',
    'description',
    'category',
    'organization',
    'organizationLogo',
    'opportunityType',
    'location',
    'mode',
    'applicationUrl',
    'applicationDeadline',
    'startDate',
    'endDate',
    'eligibility',
    'requiredSkills',
    'compensation',
    'publicationStatus',
  ];

  let contentChangedByOrganizer = false;
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(payload, field) && payload[field] !== undefined) {
      if (field === 'title' && payload.title !== opportunity.title) {
        opportunity.slug = await generateUniqueSlug(
          Opportunity,
          payload.title,
          opportunity._id,
          'campus-opportunity',
        );
      }
      if (!isAdmin && ['title', 'description', 'applicationUrl', 'organization'].includes(field)) {
        contentChangedByOrganizer = true;
      }
      opportunity[field] = payload[field];
    }
  }

  if (isAdmin && Object.prototype.hasOwnProperty.call(payload, 'featured')) {
    opportunity.featured = Boolean(payload.featured);
  }

  if (!isAdmin && contentChangedByOrganizer && opportunity.moderationStatus !== 'Pending') {
    opportunity.moderationStatus = 'Pending';
    opportunity.moderationReason = '';
    opportunity.moderatedBy = null;
    opportunity.moderatedAt = null;
  }

  await opportunity.save();

  if (!isAdmin && contentChangedByOrganizer) {
    emitLifecycleEvent(LIFECYCLE_EVENTS.OPPORTUNITY_SUBMITTED, {
      opportunityId: opportunity._id.toString(),
      title: opportunity.title,
      organization: opportunity.organization,
      submittedBy: user.id,
    });
  }

  return serializeManagedOpportunity(opportunity);
};

export const deleteOpportunity = async (opportunityId, user) => {
  const opportunity = await Opportunity.findById(opportunityId).select('+bannerImagePublicId');
  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found.');
  }

  const isAdmin = user.role === 'admin';
  if (!isAdmin && opportunity.postedBy.toString() !== user.id) {
    throw new ApiError(403, 'You are not authorized to delete this opportunity.');
  }

  if (opportunity.bannerImagePublicId) {
    await deleteCloudinaryAsset(opportunity.bannerImagePublicId);
  }

  await SavedOpportunity.deleteMany({ opportunity: opportunity._id });
  await Opportunity.deleteOne({ _id: opportunity._id });

  return { id: opportunityId, deleted: true };
};

export const attachOpportunityBanner = async (opportunityId, fileBuffer, user) => {
  const opportunity = await Opportunity.findById(opportunityId).select('+bannerImagePublicId');
  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found.');
  }

  const isAdmin = user.role === 'admin';
  if (!isAdmin && opportunity.postedBy.toString() !== user.id) {
    throw new ApiError(403, 'You are not authorized to update this opportunity banner.');
  }

  const previousPublicId = opportunity.bannerImagePublicId;
  const uploaded = await uploadOpportunityBanner(fileBuffer, opportunity._id.toString());

  opportunity.bannerImage = uploaded.url;
  opportunity.bannerImagePublicId = uploaded.publicId;
  await opportunity.save();

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await deleteCloudinaryAsset(previousPublicId);
  }

  return serializeManagedOpportunity(opportunity);
};

export const removeOpportunityBanner = async (opportunityId, user) => {
  const opportunity = await Opportunity.findById(opportunityId).select('+bannerImagePublicId');
  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found.');
  }

  const isAdmin = user.role === 'admin';
  if (!isAdmin && opportunity.postedBy.toString() !== user.id) {
    throw new ApiError(403, 'You are not authorized to remove this opportunity banner.');
  }

  if (opportunity.bannerImagePublicId) {
    await deleteCloudinaryAsset(opportunity.bannerImagePublicId);
  }

  opportunity.bannerImage = null;
  opportunity.bannerImagePublicId = null;
  await opportunity.save();

  return serializeManagedOpportunity(opportunity);
};

export const saveOpportunity = async (opportunityId, studentId) => {
  const opportunity = await Opportunity.findById(opportunityId).lean();
  if (
    !opportunity ||
    opportunity.moderationStatus !== 'Approved' ||
    !['Published', 'Closed'].includes(opportunity.publicationStatus)
  ) {
    throw new ApiError(404, 'Opportunity not found or unavailable for bookmarking.');
  }

  try {
    await SavedOpportunity.create({
      student: studentId,
      opportunity: opportunity._id,
      savedAt: new Date(),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return { opportunityId: opportunity._id.toString(), saved: true, alreadySaved: true };
    }
    throw error;
  }

  return { opportunityId: opportunity._id.toString(), saved: true, alreadySaved: false };
};

export const unsaveOpportunity = async (opportunityId, studentId) => {
  await SavedOpportunity.deleteOne({
    student: studentId,
    opportunity: opportunityId,
  });

  return { opportunityId, saved: false };
};

export const getSavedStatus = async (opportunityId, studentId) => {
  const exists = await SavedOpportunity.exists({
    student: studentId,
    opportunity: opportunityId,
  });
  return { opportunityId, saved: Boolean(exists) };
};

export const listSavedOpportunities = async (studentId, query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 12;

  const savedRows = await SavedOpportunity.find({ student: studentId })
    .sort({ savedAt: -1 })
    .populate({
      path: 'opportunity',
      match: {
        moderationStatus: 'Approved',
        publicationStatus: { $in: ['Published', 'Closed'] },
      },
      populate: { path: 'postedBy', select: 'fullName' },
    })
    .lean();

  let filtered = savedRows
    .filter((row) => row.opportunity)
    .map((row) => ({
      ...serializePublicOpportunity(row.opportunity, { isSaved: true }),
      savedAt: row.savedAt,
    }));

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filtered = filtered.filter(
      (item) =>
        regex.test(item.title) ||
        regex.test(item.organization) ||
        regex.test(item.shortDescription) ||
        item.requiredSkills.some((s) => regex.test(s)),
    );
  }
  if (query.category) {
    filtered = filtered.filter((item) => item.category === query.category);
  }
  if (query.mode) {
    filtered = filtered.filter((item) => item.mode === query.mode);
  }

  const total = filtered.length;
  const skip = (page - 1) * limit;
  const items = filtered.slice(skip, skip + limit);

  return {
    opportunities: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};
