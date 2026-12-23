import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const TOKEN_ISSUER = 'campusconnect-api';
const TOKEN_AUDIENCE = 'campusconnect-client';

export const signAccessToken = ({ userId, sessionId, role }) => {
  return jwt.sign(
    {
      sub: userId.toString(),
      sid: sessionId.toString(),
      role,
    },
    env.accessTokenSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.accessTokenTtl,
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    },
  );
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, env.accessTokenSecret, {
    algorithms: ['HS256'],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });
};

export const hashOpaqueToken = (rawToken) => {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
};

export const safeCompareHash = (hashA, hashB) => {
  if (typeof hashA !== 'string' || typeof hashB !== 'string') {
    return false;
  }
  const bufferA = Buffer.from(hashA, 'hex');
  const bufferB = Buffer.from(hashB, 'hex');
  if (bufferA.length === 0 || bufferA.length !== bufferB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufferA, bufferB);
};

export const generateRefreshSecret = () => crypto.randomBytes(48).toString('base64url');

export const formatRefreshToken = (sessionId, secret) => `${sessionId}.${secret}`;

export const parseRefreshToken = (token) => {
  if (typeof token !== 'string') {
    return null;
  }
  const dotIndex = token.indexOf('.');
  if (dotIndex <= 0 || dotIndex === token.length - 1) {
    return null;
  }
  const sessionId = token.slice(0, dotIndex);
  const secret = token.slice(dotIndex + 1);
  if (!/^[a-fA-F0-9]{24}$/.test(sessionId) || secret.length < 32) {
    return null;
  }
  return { sessionId, secret };
};

export const generatePasswordResetToken = () => {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashOpaqueToken(rawToken);
  const expiresAt = new Date(Date.now() + env.passwordResetExpiryMinutes * 60 * 1000);
  return { rawToken, tokenHash, expiresAt };
};

export const getRefreshExpiryDate = () => {
  return new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);
};

export const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/api/auth',
  maxAge: env.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
});

export const getClearRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/api/auth',
});
