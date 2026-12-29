import { z } from 'zod';
import { NOTIFICATION_TYPES } from '../models/Notification.js';

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export const notificationIdParamSchema = z.object({
  notificationId: z
    .string({ error: 'Notification ID is required.' })
    .regex(OBJECT_ID_PATTERN, { error: 'Invalid notification ID.' }),
});

export const listNotificationsQuerySchema = z.object({
  unreadOnly: z.enum(['true', 'false']).optional(),
  type: z.enum(NOTIFICATION_TYPES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(15),
});
