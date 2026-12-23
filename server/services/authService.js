import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { ApiError } from '../utils/ApiError.js';
import { comparePassword, hashPassword } from '../utils/passwordUtils.js';
import {
  formatRefreshToken,
  generateRefreshSecret,
  getRefreshExpiryDate,
  hashOpaqueToken,
  signAccessToken,
} from '../utils/tokenUtils.js';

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
