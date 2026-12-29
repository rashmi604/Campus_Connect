import crypto from 'node:crypto';
import { Event } from '../models/Event.js';

export const slugifyText = (value = '') => {
  const base = String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);

  return base || 'campus-event';
};

export const generateUniqueSlug = async (Model, title, excludeId = null, fallback = 'campus-item') => {
  const base = slugifyText(title) || fallback;
  let candidate = base;

  const query = (slug) => (excludeId ? { slug, _id: { $ne: excludeId } } : { slug });

  const exists = await Model.exists(query(candidate));
  if (!exists) {
    return candidate;
  }

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const suffix = crypto.randomBytes(2).toString('hex');
    candidate = `${base}-${suffix}`;
    if (!(await Model.exists(query(candidate)))) {
      return candidate;
    }
  }

  return `${base}-${Date.now().toString(36)}`;
};

export const generateUniqueEventSlug = async (title, excludeId = null) =>
  generateUniqueSlug(Event, title, excludeId, 'campus-event');
