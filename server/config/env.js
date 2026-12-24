import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const parsePositiveInt = (value, fallback, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isInteger(parsed) && parsed >= min && parsed <= max) {
    return parsed;
  }
  return fallback;
};

const parseBoolean = (value, fallback) => {
  if (typeof value !== 'string' || !value.trim()) {
    return fallback;
  }
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  return fallback;
};

const parseSameSite = (value, fallback) => {
  const allowed = ['lax', 'strict', 'none'];
  const normalized = value?.trim().toLowerCase();
  return allowed.includes(normalized) ? normalized : fallback;
};

const parseOrigins = (value) => {
  if (!value) {
    return ['http://localhost:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin && origin !== '*');
};

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';
const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').trim();
const corsOrigins = parseOrigins(clientUrl);

const resolveAccessTokenSecret = () => {
  const configured = process.env.ACCESS_TOKEN_SECRET?.trim() || '';
  if (configured) {
    if (isProduction && configured.length < 32) {
      throw new Error('ACCESS_TOKEN_SECRET must be at least 32 characters in production.');
    }
    return configured;
  }

  if (isProduction) {
    throw new Error('ACCESS_TOKEN_SECRET is required in production.');
  }

  if (!isTest) {
    console.warn(
      '[CampusConnect] ACCESS_TOKEN_SECRET is not set. Using an ephemeral secret for this development session.',
    );
  }
  return crypto.randomBytes(48).toString('hex');
};

const resolveTicketSecret = (accessTokenSecret) => {
  const configured = process.env.TICKET_SIGNING_SECRET?.trim() || '';
  if (configured) {
    if (isProduction && configured.length < 32) {
      throw new Error('TICKET_SIGNING_SECRET must be at least 32 characters in production.');
    }
    return configured;
  }
  return crypto.createHmac('sha256', accessTokenSecret).update('campusconnect-ticket-v1').digest('hex');
};

const accessTokenSecret = resolveAccessTokenSecret();

const cookieSameSite = parseSameSite(process.env.COOKIE_SAME_SITE, 'lax');
const cookieSecureRaw = parseBoolean(process.env.COOKIE_SECURE, isProduction);
const cookieSecure = cookieSameSite === 'none' ? true : cookieSecureRaw;

const smtpHost = process.env.SMTP_HOST?.trim() || '';
const smtpPort = parsePositiveInt(process.env.SMTP_PORT, 587, { min: 1, max: 65535 });
const smtpUser = process.env.SMTP_USER?.trim() || '';
const smtpPassword = process.env.SMTP_PASSWORD || '';
const emailFrom = process.env.EMAIL_FROM?.trim() || 'CampusConnect <no-reply@campusconnect.local>';

const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';

export const env = {
  nodeEnv,
  isProduction,
  isTest,
  port: parsePositiveInt(process.env.PORT, 5000, { min: 1, max: 65535 }),
  clientUrl: corsOrigins[0] || 'http://localhost:5173',
  corsOrigins,
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  accessTokenSecret,
  ticketSigningSecret: resolveTicketSecret(accessTokenSecret),
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL?.trim() || '15m',
  refreshTokenTtlDays: parsePositiveInt(process.env.REFRESH_TOKEN_TTL_DAYS, 7, {
    min: 1,
    max: 90,
  }),
  refreshCookieName: process.env.REFRESH_COOKIE_NAME?.trim() || 'cc_refresh_token',
  cookieSecure,
  cookieSameSite,
  bcryptSaltRounds: parsePositiveInt(process.env.BCRYPT_SALT_ROUNDS, 12, {
    min: 4,
    max: 15,
  }),
  passwordResetExpiryMinutes: parsePositiveInt(process.env.PASSWORD_RESET_EXPIRY_MINUTES, 15, {
    min: 5,
    max: 120,
  }),
  smtp: {
    host: smtpHost,
    port: smtpPort,
    user: smtpUser,
    password: smtpPassword,
    from: emailFrom,
    configured: Boolean(smtpHost && smtpUser && smtpPassword),
  },
  cloudinary: {
    cloudName: cloudinaryCloudName,
    apiKey: cloudinaryApiKey,
    apiSecret: cloudinaryApiSecret,
    configured: Boolean(cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret),
  },
  admin: {
    name: process.env.ADMIN_NAME?.trim() || '',
    email: process.env.ADMIN_EMAIL?.trim().toLowerCase() || '',
    password: process.env.ADMIN_PASSWORD || '',
  },
  organizer: {
    name: process.env.ORGANIZER_NAME?.trim() || '',
    email: process.env.ORGANIZER_EMAIL?.trim().toLowerCase() || '',
    password: process.env.ORGANIZER_PASSWORD || '',
  },
};
