import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

export const MAX_PASSWORD_BYTES = 72;
export const MIN_PASSWORD_LENGTH = 8;

export const getPasswordByteLength = (password) => Buffer.byteLength(password || '', 'utf8');

export const hashPassword = async (plainPassword) => {
  if (typeof plainPassword !== 'string' || plainPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }
  if (getPasswordByteLength(plainPassword) > MAX_PASSWORD_BYTES) {
    throw new Error(`Password cannot exceed ${MAX_PASSWORD_BYTES} bytes.`);
  }
  return bcrypt.hash(plainPassword, env.bcryptSaltRounds);
};

export const comparePassword = async (plainPassword, passwordHash) => {
  if (typeof plainPassword !== 'string' || typeof passwordHash !== 'string') {
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
};
