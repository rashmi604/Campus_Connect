import { PasswordResetToken } from '../models/PasswordResetToken.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { comparePassword, hashPassword } from '../utils/passwordUtils.js';
import {
  formatRefreshToken,
  generatePasswordResetToken,
  generateRefreshSecret,
  getRefreshExpiryDate,
  hashOpaqueToken,
  parseRefreshToken,
  safeCompareHash,
  signAccessToken,
} from '../utils/tokenUtils.js';
import { sendPasswordResetEmail } from './emailService.js';

// Precomputed valid bcrypt hash used to equalize timing when a user email does not exist.
const DUMMY_PASSWORD_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7eL5wY7nX4rH7R1eG7M4t3sP9v8kQ9u';

const normalizeMetadata = (metadata = {}) => ({
  userAgent: (metadata.userAgent || 'Unknown').slice(0, 512),
  ipAddress: (metadata.ipAddress || 'Unknown').slice(0, 128),
});

export const createSessionForUser = async (user, metadata = {}) => {
  const { userAgent, ipAddress } = normalizeMetadata(metadata);
  const refreshSecret = generateRefreshSecret();
  const refreshTokenHash = hashOpaqueToken(refreshSecret);
  const expiresAt = getRefreshExpiryDate();

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash,
    userAgent,
    ipAddress,
    expiresAt,
    lastUsedAt: new Date(),
  });

  const accessToken = signAccessToken({
    userId: user._id,
    sessionId: session._id,
    role: user.role,
  });

  const refreshToken = formatRefreshToken(session._id.toString(), refreshSecret);

  return {
    accessToken,
    refreshToken,
    session,
  };
};

export const registerStudent = async (payload, metadata = {}) => {
  const email = payload.email.trim().toLowerCase();
  const existingUser = await User.findOne({ email }).lean();

  if (existingUser) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const passwordHash = await hashPassword(payload.password);

  let user;
  try {
    user = await User.create({
      fullName: payload.fullName,
      email,
      passwordHash,
      role: 'student',
      accountStatus: 'active',
      college: payload.college,
      course: payload.course,
      yearOfStudy: payload.yearOfStudy,
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'An account with this email address already exists.');
    }
    throw error;
  }

  const { accessToken, refreshToken } = await createSessionForUser(user, metadata);

  return {
    user: user.toSafeObject(),
    accessToken,
    refreshToken,
  };
};

export const loginUser = async ({ email, password }, metadata = {}) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    await comparePassword(password, DUMMY_PASSWORD_HASH);
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.accountStatus !== 'active') {
    throw new ApiError(403, 'Your account is currently suspended. Please contact an administrator.');
  }

  const { accessToken, refreshToken } = await createSessionForUser(user, metadata);

  return {
    user: user.toSafeObject(),
    accessToken,
    refreshToken,
  };
};

export const rotateRefreshSession = async (rawRefreshToken, metadata = {}) => {
  const parsed = parseRefreshToken(rawRefreshToken);
  if (!parsed) {
    throw new ApiError(401, 'Invalid or missing refresh token.');
  }

  const now = new Date();
  const presentedHash = hashOpaqueToken(parsed.secret);
  const existingSession = await Session.findById(parsed.sessionId).select('+refreshTokenHash');

  if (!existingSession) {
    throw new ApiError(401, 'Session not found. Please log in again.');
  }

  if (existingSession.revokedAt) {
    throw new ApiError(401, 'Session has been revoked. Please log in again.');
  }

  if (existingSession.expiresAt <= now) {
    await Session.updateOne(
      { _id: existingSession._id, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    throw new ApiError(401, 'Session has expired. Please log in again.');
  }

  if (!safeCompareHash(presentedHash, existingSession.refreshTokenHash)) {
    await Session.updateOne(
      { _id: existingSession._id, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    throw new ApiError(401, 'Refresh token reuse detected. Session has been revoked.');
  }

  const { userAgent, ipAddress } = normalizeMetadata(metadata);
  const newRefreshSecret = generateRefreshSecret();
  const newRefreshHash = hashOpaqueToken(newRefreshSecret);
  const newExpiresAt = getRefreshExpiryDate();

  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: existingSession._id,
      revokedAt: null,
      refreshTokenHash: existingSession.refreshTokenHash,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        refreshTokenHash: newRefreshHash,
        lastUsedAt: now,
        expiresAt: newExpiresAt,
        userAgent,
        ipAddress,
      },
    },
    { returnDocument: 'after' },
  );

  if (!updatedSession) {
    await Session.updateOne(
      { _id: existingSession._id, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    throw new ApiError(401, 'Refresh token reuse detected. Session has been revoked.');
  }

  const user = await User.findById(updatedSession.userId);
  if (!user) {
    await Session.updateOne({ _id: updatedSession._id }, { $set: { revokedAt: now } });
    throw new ApiError(401, 'Account not found. Please log in again.');
  }

  if (user.accountStatus !== 'active') {
    await Session.updateOne({ _id: updatedSession._id }, { $set: { revokedAt: now } });
    throw new ApiError(403, 'Your account is currently suspended. Please contact an administrator.');
  }

  const accessToken = signAccessToken({
    userId: user._id,
    sessionId: updatedSession._id,
    role: user.role,
  });

  return {
    user: user.toSafeObject(),
    accessToken,
    refreshToken: formatRefreshToken(updatedSession._id.toString(), newRefreshSecret),
  };
};

export const revokeSessionByRefreshToken = async (rawRefreshToken) => {
  const parsed = parseRefreshToken(rawRefreshToken);
  if (!parsed) {
    return false;
  }

  const session = await Session.findById(parsed.sessionId).select('+refreshTokenHash');
  if (!session || session.revokedAt) {
    return false;
  }

  const presentedHash = hashOpaqueToken(parsed.secret);
  if (!safeCompareHash(presentedHash, session.refreshTokenHash)) {
    return false;
  }

  await Session.updateOne(
    { _id: session._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  return true;
};

export const revokeAllUserSessions = async (userId) => {
  const result = await Session.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  return result.modifiedCount;
};

export const requestPasswordReset = async (email) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || user.accountStatus !== 'active') {
    return { dispatched: false };
  }

  const now = new Date();
  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: now } },
  );

  const { rawToken, tokenHash, expiresAt } = generatePasswordResetToken();
  await PasswordResetToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
  });

  const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;
  await sendPasswordResetEmail({
    to: user.email,
    fullName: user.fullName,
    resetUrl,
  });

  return { dispatched: true };
};

export const resetPasswordWithToken = async (rawToken, newPassword) => {
  const tokenHash = hashOpaqueToken(rawToken);
  const now = new Date();

  const resetRecord = await PasswordResetToken.findOneAndUpdate(
    {
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { usedAt: now } },
    { returnDocument: 'after' },
  );

  if (!resetRecord) {
    throw new ApiError(400, 'This password reset link is invalid or has expired.');
  }

  const user = await User.findById(resetRecord.userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(400, 'Unable to reset password for this account.');
  }

  if (user.accountStatus !== 'active') {
    throw new ApiError(403, 'Your account is currently suspended. Please contact an administrator.');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.passwordChangedAt = now;
  await user.save();

  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: now } },
  );

  await revokeAllUserSessions(user._id);

  return { user: user.toSafeObject() };
};
