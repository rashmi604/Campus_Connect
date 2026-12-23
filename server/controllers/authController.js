import { env } from '../config/env.js';
import { loginUser, registerStudent } from '../services/authService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { getRefreshCookieOptions } from '../utils/tokenUtils.js';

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
