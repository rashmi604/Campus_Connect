import mongoose from 'mongoose';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';

export const optionalAuthenticate = async (req, _res, next) => {
  const authHeader = req.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next();
  }

  try {
    const decoded = verifyAccessToken(token);
    const { sub: userId, sid: sessionId, iat } = decoded || {};
    if (
      !userId ||
      !sessionId ||
      !mongoose.Types.ObjectId.isValid(userId) ||
      !mongoose.Types.ObjectId.isValid(sessionId)
    ) {
      return next();
    }

    const session = await Session.findOne({
      _id: sessionId,
      userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).lean();
    if (!session) {
      return next();
    }

    const user = await User.findById(userId);
    if (!user || user.accountStatus !== 'active') {
      return next();
    }

    if (user.passwordChangedAt) {
      const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (typeof iat === 'number' && iat < changedAtSeconds) {
        return next();
      }
    }

    req.user = user.toSafeObject();
    req.sessionId = sessionId;
  } catch {
    // Public endpoints gracefully fall back to unauthenticated context.
  }

  return next();
};
