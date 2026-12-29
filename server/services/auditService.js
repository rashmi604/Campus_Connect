import { AuditLog } from '../models/AuditLog.js';

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const recordAuditLog = async ({
  actorId,
  action,
  targetType,
  targetId = '',
  reason = '',
  metadata = {},
  ipAddress = '',
}) => {
  if (!actorId || !action || !targetType) return null;

  return AuditLog.create({
    actor: actorId,
    action: String(action).slice(0, 80),
    targetType,
    targetId: String(targetId || '').slice(0, 100),
    reason: String(reason || '').slice(0, 500),
    metadata,
    ipAddress: String(ipAddress || '').slice(0, 64),
  });
};

export const listAuditLogs = async (query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.action) {
    filter.action = new RegExp(escapeRegex(query.action), 'i');
  }
  if (query.targetType) {
    filter.targetType = query.targetType;
  }
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) {
      const end = new Date(query.to);
      end.setUTCHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const [docs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'fullName email role')
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs: docs.map((doc) => ({
      id: doc._id.toString(),
      action: doc.action,
      targetType: doc.targetType,
      targetId: doc.targetId,
      reason: doc.reason || '',
      metadata: doc.metadata || {},
      ipAddress: doc.ipAddress || '',
      actor: doc.actor
        ? {
            id: doc.actor._id.toString(),
            fullName: doc.actor.fullName,
            email: doc.actor.email,
            role: doc.actor.role,
          }
        : null,
      createdAt: doc.createdAt,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};
