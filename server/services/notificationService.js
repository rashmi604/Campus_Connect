import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';

const sanitizeActionUrl = (value) => {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 300);
  }
  return '';
};

const serializeNotification = (doc) => ({
  id: doc._id.toString(),
  type: doc.type,
  title: doc.title,
  message: doc.message,
  actionUrl: doc.actionUrl || '',
  metadata: doc.metadata || {},
  read: Boolean(doc.readAt),
  readAt: doc.readAt || null,
  createdAt: doc.createdAt,
});

export const createNotificationSafe = async ({
  recipient,
  type,
  title,
  message,
  actionUrl = '',
  metadata = {},
  deduplicationKey,
}) => {
  if (!recipient) return null;

  try {
    const doc = await Notification.create({
      recipient,
      type,
      title: String(title || '').slice(0, 160),
      message: String(message || '').slice(0, 600),
      actionUrl: sanitizeActionUrl(actionUrl),
      metadata,
      ...(deduplicationKey ? { deduplicationKey: String(deduplicationKey).slice(0, 200) } : {}),
    });
    return serializeNotification(doc);
  } catch (error) {
    if (error?.code === 11000) {
      return null;
    }
    throw error;
  }
};

export const createBulkNotificationsSafe = async (items = []) => {
  if (!Array.isArray(items) || items.length === 0) {
    return { inserted: 0 };
  }

  const docs = items
    .filter((item) => item?.recipient)
    .map((item) => ({
      recipient: item.recipient,
      type: item.type,
      title: String(item.title || '').slice(0, 160),
      message: String(item.message || '').slice(0, 600),
      actionUrl: sanitizeActionUrl(item.actionUrl),
      metadata: item.metadata || {},
      ...(item.deduplicationKey
        ? { deduplicationKey: String(item.deduplicationKey).slice(0, 200) }
        : {}),
    }));

  if (docs.length === 0) {
    return { inserted: 0 };
  }

  try {
    const result = await Notification.insertMany(docs, { ordered: false });
    return { inserted: result.length };
  } catch (error) {
    // Ordered:false continues inserting non-duplicates and throws bulk write error for E11000 duplicates.
    if (error?.code === 11000 || Array.isArray(error?.writeErrors)) {
      const inserted = error?.insertedDocs?.length || 0;
      return { inserted };
    }
    throw error;
  }
};

export const listNotifications = async (recipientId, query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 15;
  const skip = (page - 1) * limit;

  const filter = { recipient: recipientId };
  if (query.unreadOnly === 'true') {
    filter.readAt = null;
  }
  if (query.type) {
    filter.type = query.type;
  }

  const [docs, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: recipientId, readAt: null }),
  ]);

  return {
    notifications: docs.map(serializeNotification),
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getUnreadCount = async (recipientId) => {
  const unreadCount = await Notification.countDocuments({
    recipient: recipientId,
    readAt: null,
  });
  return { unreadCount };
};

export const markNotificationAsRead = async (notificationId, recipientId) => {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: recipientId },
    { $set: { readAt: new Date() } },
    { returnDocument: 'after' },
  ).lean();

  if (!updated) {
    throw new ApiError(404, 'Notification not found.');
  }

  return serializeNotification(updated);
};

export const markAllNotificationsAsRead = async (recipientId) => {
  const result = await Notification.updateMany(
    { recipient: recipientId, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return { modifiedCount: result.modifiedCount || 0 };
};

export const deleteNotification = async (notificationId, recipientId) => {
  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: recipientId,
  }).lean();

  if (!deleted) {
    throw new ApiError(404, 'Notification not found.');
  }

  return { id: notificationId, deleted: true };
};
