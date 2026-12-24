import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { hashOpaqueToken, safeCompareHash } from '../utils/tokenUtils.js';

export const generateRegistrationNumber = () => {
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  const yearPart = new Date().getUTCFullYear();
  return `CC-${yearPart}-${randomPart}`;
};

export const deriveTicketCode = (registrationId, ticketVersion = 1) => {
  const digest = crypto
    .createHmac('sha256', env.ticketSigningSecret)
    .update(`${registrationId.toString()}:v${ticketVersion}`)
    .digest('base64url')
    .slice(0, 40);

  return `cct_${digest}`;
};

export const createTicketCredential = (registrationId, ticketVersion = 1) => {
  const ticketCode = deriveTicketCode(registrationId, ticketVersion);
  const ticketTokenHash = hashOpaqueToken(ticketCode);
  return { ticketCode, ticketTokenHash, ticketVersion };
};

export const verifyDerivedTicketHash = (registrationId, ticketVersion, storedHash) => {
  const ticketCode = deriveTicketCode(registrationId, ticketVersion);
  const computedHash = hashOpaqueToken(ticketCode);
  if (!safeCompareHash(computedHash, storedHash)) {
    return null;
  }
  return ticketCode;
};

export const hashTicketCode = (rawTicketCode) => hashOpaqueToken(String(rawTicketCode).trim());
