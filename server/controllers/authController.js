import { env } from '../config/env.js';
import {
  loginUser,
  registerStudent,
  requestPasswordReset,
  resetPasswordWithToken,
  revokeAllUserSessions,
  revokeSessionByRefreshToken,
  rotateRefreshSession,
} from '../services/authService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import {
  getClearRefreshCookieOptions,
  getRefreshCookieOptions,
} from '../utils/tokenUtils.js';

const getRequestMetadata = (req) => ({
  userAgent: req.get('user-agent') || 'Unknown',
  ipAddress: req.ip || req.socket?.remoteAddress || 'Unknown',
});

export const register = async (req, res) => {
  const { user, accessToken, refreshToken } = await registerStudent(
    req.body,
    getRequestMetadata(req),
  );

  res.cookie(env.refreshCookieName, refreshToken, getRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful.',
    accessToken,
    user,
  });
};

export const login = async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUser(
    req.body,
    getRequestMetadata(req),
  );

  res.cookie(env.refreshCookieName, refreshToken, getRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful.',
    accessToken,
    user,
  });
};

export const refresh = async (req, res) => {
  const rawRefreshToken = req.cookies?.[env.refreshCookieName];

  try {
    const { user, accessToken, refreshToken } = await rotateRefreshSession(
      rawRefreshToken,
      getRequestMetadata(req),
    );

    res.cookie(env.refreshCookieName, refreshToken, getRefreshCookieOptions());

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Session refreshed.',
      accessToken,
      user,
    });
  } catch (error) {
    res.clearCookie(env.refreshCookieName, getClearRefreshCookieOptions());
    throw error;
  }
};

export const logout = async (req, res) => {
  const rawRefreshToken = req.cookies?.[env.refreshCookieName];
  if (rawRefreshToken) {
    await revokeSessionByRefreshToken(rawRefreshToken);
  }
  res.clearCookie(env.refreshCookieName, getClearRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully.',
  });
};

export const logoutAll = async (req, res) => {
  await revokeAllUserSessions(req.user.id);
  res.clearCookie(env.refreshCookieName, getClearRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out from all active sessions.',
  });
};

export const getCurrentUser = (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authenticated user retrieved.',
    user: req.user,
  });
};

export const forgotPassword = async (req, res) => {
  await requestPasswordReset(req.body.email);

  return sendSuccess(res, {
    statusCode: 200,
    message:
      'If an active account matches that email address, password reset instructions have been sent.',
  });
};

export const resetPassword = async (req, res) => {
  const token = req.validated?.params?.token || req.params.token;
  await resetPasswordWithToken(token, req.body.password);
  res.clearCookie(env.refreshCookieName, getClearRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password has been reset successfully. Please log in with your new password.',
  });
};
