import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const extractOriginFromReferer = (referer) => {
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
};

export const verifyRequestOrigin = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get('origin')?.trim().replace(/\/+$/, '');
  const referer = req.get('referer')?.trim();
  const host = req.get('host');
  const expectedSameOrigin = host ? `${req.protocol}://${host}` : null;

  const isAllowed = (candidate) => {
    if (!candidate) return false;
    return env.corsOrigins.includes(candidate) || (expectedSameOrigin && candidate === expectedSameOrigin);
  };

  if (origin) {
    if (!isAllowed(origin)) {
      return next(new ApiError(403, 'Request origin is not permitted.'));
    }
    return next();
  }

  if (referer) {
    const refererOrigin = extractOriginFromReferer(referer);
    if (!isAllowed(refererOrigin)) {
      return next(new ApiError(403, 'Request referer origin is not permitted.'));
    }
  }

  return next();
};
