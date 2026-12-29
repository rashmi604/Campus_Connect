import { z } from 'zod';
import { EVENT_CATEGORIES, EVENT_STATUSES } from '../models/Event.js';
import {
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_MODERATION_STATUSES,
  OPPORTUNITY_PUBLICATION_STATUSES,
} from '../models/Opportunity.js';
import { ACCOUNT_STATUSES, USER_ROLES } from '../models/User.js';

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export const userIdParamSchema = z.object({
  userId: z
    .string({ error: 'User ID is required.' })
    .regex(OBJECT_ID_PATTERN, { error: 'Invalid user ID.' }),
});

export const adminListUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(USER_ROLES).optional(),
  accountStatus: z.enum(ACCOUNT_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(15),
});

export const updateUserStatusSchema = z
  .object({
    accountStatus: z.enum(ACCOUNT_STATUSES, { error: 'Invalid account status.' }),
    reason: z.string().trim().max(500).optional(),
  })
  .strict({ error: 'Unexpected fields provided.' });

export const updateUserRoleSchema = z
  .object({
    // Admin promotion is strictly restricted to CLI provisioning (seed:admin).
    role: z.enum(['student', 'organizer'], {
      error: 'Only student or organizer roles can be assigned via admin panel.',
    }),
    reason: z.string().trim().max(500).optional(),
  })
  .strict({ error: 'Unexpected fields provided.' });

export const adminListEventsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  status: z.enum(EVENT_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(15),
});

export const moderateEventCancelSchema = z
  .object({
    reason: z
      .string({ error: 'Please provide a moderation reason.' })
      .trim()
      .min(4, { error: 'Moderation reason must be at least 4 characters.' })
      .max(500, { error: 'Reason cannot exceed 500 characters.' }),
  })
  .strict({ error: 'Unexpected fields provided.' });

export const adminListOpportunitiesQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(OPPORTUNITY_CATEGORIES).optional(),
  moderationStatus: z.enum(OPPORTUNITY_MODERATION_STATUSES).optional(),
  publicationStatus: z.enum(OPPORTUNITY_PUBLICATION_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(15),
});

export const moderateOpportunitySchema = z
  .object({
    moderationStatus: z.enum(['Approved', 'Rejected']).optional(),
    publicationStatus: z.enum(['Published', 'Closed', 'Archived', 'Draft']).optional(),
    featured: z.boolean().optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict({ error: 'Unexpected fields provided.' });

export const auditLogsQuerySchema = z.object({
  action: z.string().trim().max(80).optional(),
  targetType: z.enum(['User', 'Event', 'Opportunity', 'Announcement', 'System']).optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const analyticsRangeQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(24).optional().default(6),
});
