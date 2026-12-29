import { z } from 'zod';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_PRIORITIES,
  ANNOUNCEMENT_STATUSES,
} from '../models/Announcement.js';

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

const optionalDateSchema = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    return val instanceof Date ? val : new Date(val);
  })
  .refine((date) => date === undefined || date === null || !Number.isNaN(date.getTime()), {
    error: 'Please provide a valid date.',
  });

export const announcementIdParamSchema = z.object({
  announcementId: z
    .string({ error: 'Announcement ID is required.' })
    .regex(OBJECT_ID_PATTERN, { error: 'Invalid announcement ID.' }),
});

export const createAnnouncementSchema = z
  .object({
    title: z
      .string({ error: 'Title is required.' })
      .trim()
      .min(4, { error: 'Title must be at least 4 characters.' })
      .max(160, { error: 'Title cannot exceed 160 characters.' }),
    summary: z.string().trim().max(280).optional(),
    content: z
      .string({ error: 'Content is required.' })
      .trim()
      .min(10, { error: 'Content must be at least 10 characters.' })
      .max(8000, { error: 'Content cannot exceed 8000 characters.' }),
    category: z.enum(ANNOUNCEMENT_CATEGORIES).optional().default('General'),
    audience: z.enum(ANNOUNCEMENT_AUDIENCES).optional().default('All'),
    priority: z.enum(ANNOUNCEMENT_PRIORITIES).optional().default('Normal'),
    expiresAt: optionalDateSchema,
    publishedAt: optionalDateSchema,
  })
  .strict({ error: 'Unexpected fields provided.' });

export const updateAnnouncementSchema = z
  .object({
    title: z.string().trim().min(4).max(160).optional(),
    summary: z.string().trim().max(280).optional(),
    content: z.string().trim().min(10).max(8000).optional(),
    category: z.enum(ANNOUNCEMENT_CATEGORIES).optional(),
    audience: z.enum(ANNOUNCEMENT_AUDIENCES).optional(),
    priority: z.enum(ANNOUNCEMENT_PRIORITIES).optional(),
    expiresAt: optionalDateSchema,
    publishedAt: optionalDateSchema,
  })
  .strict({ error: 'Unexpected or protected fields provided.' });

export const listPublicAnnouncementsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(ANNOUNCEMENT_CATEGORIES).optional(),
  priority: z.enum(ANNOUNCEMENT_PRIORITIES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export const listAdminAnnouncementsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(ANNOUNCEMENT_CATEGORIES).optional(),
  audience: z.enum(ANNOUNCEMENT_AUDIENCES).optional(),
  status: z.enum(ANNOUNCEMENT_STATUSES).optional(),
  priority: z.enum(ANNOUNCEMENT_PRIORITIES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(15),
});
