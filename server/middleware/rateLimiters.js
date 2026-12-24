import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const buildLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
      });
    },
  });

export const authRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

export const refreshRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Too many session refresh requests. Please try again shortly.',
});

export const passwordResetRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many password reset requests. Please try again in 15 minutes.',
});

export const registrationRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Too many registration requests. Please try again shortly.',
});

export const attendanceRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Too many check-in requests. Please try again shortly.',
});
