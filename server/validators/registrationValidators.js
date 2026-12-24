import { z } from 'zod';
import { ATTENDANCE_STATUSES, REGISTRATION_STATUSES } from '../models/Registration.js';

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export const registrationIdParamSchema = z.object({
  registrationId: z.string().regex(OBJECT_ID_PATTERN, 'Invalid registration ID format'),
});

export const myRegistrationsQuerySchema = z.object({
  tab: z.enum(['upcoming', 'past', 'cancelled', 'all']).optional().default('upcoming'),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export const checkInBodySchema = z.object({
  ticketCode: z
    .string({ error: 'Ticket code is required' })
    .trim()
    .min(16, 'Invalid ticket code format')
    .max(128, 'Invalid ticket code format'),
});

export const attendanceListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  registrationStatus: z.enum(REGISTRATION_STATUSES).optional(),
  attendanceStatus: z.enum(ATTENDANCE_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});
