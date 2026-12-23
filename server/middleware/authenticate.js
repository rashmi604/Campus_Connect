import mongoose from 'mongoose';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';

export const authenticate = async (req, _res, next) => {
  try {
    const authHeader = req.get('authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. Please log in.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is missing.');
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Access token expired.');
      }
      throw new ApiError(401, 'Invalid authentication token.');
    }

    const { sub: userId, sid: sessionId, iat } = decoded || {};
    if (
      !userId ||
      !sessionId ||
      !mongoose.Types.ObjectId.isValid(userId) ||
      !mongoose.Types.ObjectId.isValid(sessionId)
    ) {
      throw new ApiError(401, 'Invalid authentication token payload.');
    }

    const session = await Session.findOne({
      _id: sessionId,
      userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).lean();

    if (!session) {
      throw new ApiError(401, 'Session is no longer active. Please log in again.');
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(401, 'User account not found.');
    }

    if (user.accountStatus !== 'active') {
      throw new ApiError(403, 'Your account is currently suspended.');
    }

    if (user.passwordChangedAt) {
      const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (typeof iat === 'number' && iat < changedAtSeconds) {
        throw new ApiError(401, 'Password was changed recently. Please log in again.');
      }
    }

    req.user = user.toSafeObject();
    req.sessionId = sessionId;
    return next();
  } catch (error) {
    return next(error);
  }
};
