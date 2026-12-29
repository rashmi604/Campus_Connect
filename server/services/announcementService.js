import { Announcement } from '../models/Announcement.js';
import { ApiError } from '../utils/ApiError.js';
import { emitLifecycleEvent, LIFECYCLE_EVENTS } from '../utils/eventLifecycleHooks.js';
import { generateUniqueSlug } from '../utils/slugUtils.js';

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Strip raw HTML tags and script/javascript URIs so stored content is always safe plain/markdown text.
export const sanitizeAnnouncementText = (raw = '') =>
  String(raw)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
    .trim();

const resolveAllowedAudiences = (user) => {
  if (!user) return ['All'];
  if (user.role === 'admin') return ['All', 'Students', 'Organizers'];
  if (user.role === 'organizer') return ['All', 'Organizers'];
  return ['All', 'Students'];
};

const serializeAnnouncement = (doc, { includeAdminMeta = false } = {}) => ({
  id: doc._id.toString(),
  title: doc.title,
  slug: doc.slug,
  summary: doc.summary || '',
  content: doc.content,
  category: doc.category,
  audience: doc.audience,
  priority: doc.priority,
  status: doc.status,
  publishedAt: doc.publishedAt || null,
  expiresAt: doc.expiresAt || null,
  createdBy:
    doc.createdBy && typeof doc.createdBy === 'object' && doc.createdBy.fullName
      ? { id: doc.createdBy._id.toString(), fullName: doc.createdBy.fullName }
      : undefined,
  ...(includeAdminMeta ? { updatedBy: doc.updatedBy?.toString?.() || null } : {}),
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

export const listPublicAnnouncements = async (query = {}, currentUser = null) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;
  const now = new Date();

  const filter = {
    status: 'Published',
    audience: { $in: resolveAllowedAudiences(currentUser) },
    $and: [
      { $or: [{ publishedAt: null }, { publishedAt: { $lte: now } }] },
      { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
    ],
  };

  if (query.category) filter.category = query.category;
  if (query.priority) filter.priority = query.priority;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$and.push({
      $or: [{ title: regex }, { summary: regex }, { content: regex }],
    });
  }

  const [docs, total] = await Promise.all([
    Announcement.find(filter)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'fullName')
      .lean(),
    Announcement.countDocuments(filter),
  ]);

  return {
    announcements: docs.map((doc) => serializeAnnouncement(doc)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getPublicAnnouncementBySlug = async (slug, currentUser = null) => {
  const now = new Date();
  const doc = await Announcement.findOne({ slug: String(slug).toLowerCase() })
    .populate('createdBy', 'fullName')
    .lean();

  if (!doc) {
    throw new ApiError(404, 'Announcement not found.');
  }

  const isAdmin = currentUser?.role === 'admin';
  const allowedAudiences = resolveAllowedAudiences(currentUser);
  const isPublishedAndActive =
    doc.status === 'Published' &&
    allowedAudiences.includes(doc.audience) &&
    (!doc.publishedAt || new Date(doc.publishedAt) <= now) &&
    (!doc.expiresAt || new Date(doc.expiresAt) > now);

  if (!isAdmin && !isPublishedAndActive) {
    throw new ApiError(404, 'Announcement not found.');
  }

  return serializeAnnouncement(doc, { includeAdminMeta: isAdmin });
};

export const listAdminAnnouncements = async (query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 15;
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.category) filter.category = query.category;
  if (query.audience) filter.audience = query.audience;
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { summary: regex }, { content: regex }];
  }

  const [docs, total] = await Promise.all([
    Announcement.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'fullName')
      .lean(),
    Announcement.countDocuments(filter),
  ]);

  return {
    announcements: docs.map((doc) => serializeAnnouncement(doc, { includeAdminMeta: true })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const createAnnouncement = async (payload, adminUser) => {
  const title = sanitizeAnnouncementText(payload.title);
  const content = sanitizeAnnouncementText(payload.content);
  const summary = payload.summary
    ? sanitizeAnnouncementText(payload.summary)
    : content.slice(0, 180);

  if (title.length < 4 || content.length < 10) {
    throw new ApiError(400, 'Announcement title and content must remain valid after sanitization.');
  }

  const slug = await generateUniqueSlug(Announcement, title, null, 'campus-announcement');
  const doc = await Announcement.create({
    title,
    slug,
    summary,
    content,
    category: payload.category || 'General',
    audience: payload.audience || 'All',
    priority: payload.priority || 'Normal',
    status: 'Draft',
    publishedAt: payload.publishedAt ?? null,
    expiresAt: payload.expiresAt ?? null,
    createdBy: adminUser.id,
    updatedBy: adminUser.id,
  });

  await doc.populate('createdBy', 'fullName');
  return serializeAnnouncement(doc, { includeAdminMeta: true });
};

export const updateAnnouncement = async (announcementId, payload, adminUser) => {
  const doc = await Announcement.findById(announcementId);
  if (!doc) {
    throw new ApiError(404, 'Announcement not found.');
  }

  if (payload.title !== undefined) {
    const cleanTitle = sanitizeAnnouncementText(payload.title);
    if (cleanTitle.length < 4) {
      throw new ApiError(400, 'Title must be at least 4 characters.');
    }
    if (cleanTitle !== doc.title) {
      doc.slug = await generateUniqueSlug(Announcement, cleanTitle, doc._id, 'campus-announcement');
    }
    doc.title = cleanTitle;
  }
  if (payload.content !== undefined) {
    const cleanContent = sanitizeAnnouncementText(payload.content);
    if (cleanContent.length < 10) {
      throw new ApiError(400, 'Content must be at least 10 characters.');
    }
    doc.content = cleanContent;
  }
  if (payload.summary !== undefined) {
    doc.summary = sanitizeAnnouncementText(payload.summary);
  }
  if (payload.category !== undefined) doc.category = payload.category;
  if (payload.audience !== undefined) doc.audience = payload.audience;
  if (payload.priority !== undefined) doc.priority = payload.priority;
  if (payload.expiresAt !== undefined) doc.expiresAt = payload.expiresAt;
  if (payload.publishedAt !== undefined) doc.publishedAt = payload.publishedAt;

  doc.updatedBy = adminUser.id;
  await doc.save();
  await doc.populate('createdBy', 'fullName');

  return serializeAnnouncement(doc, { includeAdminMeta: true });
};

export const publishAnnouncement = async (announcementId, adminUser) => {
  const doc = await Announcement.findById(announcementId);
  if (!doc) {
    throw new ApiError(404, 'Announcement not found.');
  }
  if (doc.status === 'Archived') {
    throw new ApiError(400, 'Archived announcements cannot be published directly.');
  }
  if (doc.expiresAt && new Date(doc.expiresAt) <= new Date()) {
    throw new ApiError(400, 'Update the expiry date before publishing this announcement.');
  }

  const alreadyPublished = doc.status === 'Published';
  doc.status = 'Published';
  doc.publishedAt = doc.publishedAt || new Date();
  doc.updatedBy = adminUser.id;
  await doc.save();
  await doc.populate('createdBy', 'fullName');

  if (!alreadyPublished && new Date(doc.publishedAt) <= new Date()) {
    emitLifecycleEvent(LIFECYCLE_EVENTS.ANNOUNCEMENT_PUBLISHED, {
      announcementId: doc._id.toString(),
      slug: doc.slug,
      title: doc.title,
      summary: doc.summary,
      audience: doc.audience,
      priority: doc.priority,
    });
  }

  return serializeAnnouncement(doc, { includeAdminMeta: true });
};

export const archiveAnnouncement = async (announcementId, adminUser) => {
  const doc = await Announcement.findById(announcementId);
  if (!doc) {
    throw new ApiError(404, 'Announcement not found.');
  }
  doc.status = 'Archived';
  doc.updatedBy = adminUser.id;
  await doc.save();
  await doc.populate('createdBy', 'fullName');
  return serializeAnnouncement(doc, { includeAdminMeta: true });
};

export const deleteAnnouncement = async (announcementId) => {
  const doc = await Announcement.findById(announcementId);
  if (!doc) {
    throw new ApiError(404, 'Announcement not found.');
  }
  if (doc.status !== 'Draft') {
    throw new ApiError(400, 'Only Draft announcements can be deleted. Archive published notices instead.');
  }
  await Announcement.deleteOne({ _id: doc._id });
  return { id: announcementId, deleted: true };
};
