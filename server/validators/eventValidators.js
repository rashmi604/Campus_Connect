import { z } from 'zod';
import { EVENT_CATEGORIES, EVENT_MODES, EVENT_STATUSES } from '../models/Event.js';
import { normalizeTagList } from '../models/User.js';

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

const PROTECTED_EVENT_FIELDS = new Set([
  'organizer',
  'registeredCount',
  'slug',
  'status',
  'bannerImage',
  'bannerImagePublicId',
  'id',
  '_id',
  'createdAt',
  'updatedAt',
]);

const optionalHttpsUrl = (label) =>
  z
    .string({ error: `${label} must be text` })
    .trim()
    .max(400, `${label} cannot exceed 400 characters`)
    .refine((value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:' && Boolean(parsed.hostname) && parsed.hostname.includes('.');
      } catch {
        return false;
      }
    }, `${label} must be a valid HTTPS URL`);

const isoDateField = (label) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), `${label} must be a valid date/time`)
    .transform((value) => new Date(value));

const eventTagsField = z
  .array(
    z
      .string({ error: 'Each tag must be text' })
      .trim()
      .min(1, 'Tags cannot be empty')
      .max(30, 'Each tag cannot exceed 30 characters'),
    { error: 'Tags must be a list of strings' },
  )
  .transform((items) => normalizeTagList(items))
  .refine((items) => items.length <= 10, 'You can add up to 10 tags');

const baseEventFields = {
  title: z
    .string({ error: 'Event title is required' })
    .trim()
    .min(3, 'Event title must be at least 3 characters')
    .max(140, 'Event title cannot exceed 140 characters'),
  shortDescription: z
    .string({ error: 'Short description must be text' })
    .trim()
    .max(260, 'Short description cannot exceed 260 characters')
    .optional(),
  description: z
    .string({ error: 'Event description is required' })
    .trim()
    .min(20, 'Event description must be at least 20 characters')
    .max(5000, 'Event description cannot exceed 5000 characters'),
  category: z.enum(EVENT_CATEGORIES, { error: 'Please select a valid event category' }),
  venue: z
    .string({ error: 'Venue must be text' })
    .trim()
    .max(240, 'Venue cannot exceed 240 characters')
    .optional(),
  eventMode: z.enum(EVENT_MODES, { error: 'Please select a valid event mode' }),
  onlineMeetingUrl: optionalHttpsUrl('Online meeting URL').optional(),
  startDate: isoDateField('Start date'),
  endDate: isoDateField('End date'),
  registrationDeadline: isoDateField('Registration deadline'),
  capacity: z.coerce
    .number({ error: 'Capacity must be a number' })
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(100000, 'Capacity cannot exceed 100,000'),
  requirements: z
    .string({ error: 'Requirements must be text' })
    .trim()
    .max(2000, 'Requirements cannot exceed 2000 characters')
    .optional(),
  eligibility: z
    .string({ error: 'Eligibility must be text' })
    .trim()
    .max(500, 'Eligibility cannot exceed 500 characters')
    .optional(),
  contactEmail: z
    .string({ error: 'Contact email must be text' })
    .trim()
    .toLowerCase()
    .max(254, 'Contact email cannot exceed 254 characters')
    .refine(
      (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      'Please provide a valid contact email',
    )
    .optional(),
  tags: eventTagsField.optional(),
};

export const createEventSchema = z
  .object(baseEventFields)
  .passthrough()
  .superRefine((data, ctx) => {
    for (const key of Object.keys(data)) {
      if (PROTECTED_EVENT_FIELDS.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `Field "${key}" cannot be supplied directly`,
        });
      }
    }

    if (data.endDate <= data.startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date must be after start date',
      });
    }

    if (data.registrationDeadline > data.startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['registrationDeadline'],
        message: 'Registration deadline cannot be after event start date',
      });
    }

    if ((data.eventMode === 'Offline' || data.eventMode === 'Hybrid') && !data.venue?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['venue'],
        message: `Venue is required for ${data.eventMode} events`,
      });
    }

    if (data.eventMode === 'Online' && !data.venue?.trim() && !data.onlineMeetingUrl?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['onlineMeetingUrl'],
        message: 'Provide an HTTPS meeting link or platform location for Online events',
      });
    }
  })
  .transform((data) => {
    const allowed = Object.keys(baseEventFields);
    const clean = {};
    for (const key of allowed) {
      if (key in data && data[key] !== undefined) {
        clean[key] = data[key];
      }
    }
    return clean;
  });

export const updateEventSchema = z
  .object({
    title: baseEventFields.title.optional(),
    shortDescription: baseEventFields.shortDescription,
    description: baseEventFields.description.optional(),
    category: baseEventFields.category.optional(),
    venue: baseEventFields.venue,
    eventMode: baseEventFields.eventMode.optional(),
    onlineMeetingUrl: baseEventFields.onlineMeetingUrl,
    startDate: baseEventFields.startDate.optional(),
    endDate: baseEventFields.endDate.optional(),
    registrationDeadline: baseEventFields.registrationDeadline.optional(),
    capacity: baseEventFields.capacity.optional(),
    requirements: baseEventFields.requirements,
    eligibility: baseEventFields.eligibility,
    contactEmail: baseEventFields.contactEmail,
    tags: baseEventFields.tags,
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const allowed = new Set(Object.keys(baseEventFields));
    for (const key of Object.keys(data)) {
      if (PROTECTED_EVENT_FIELDS.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `Field "${key}" cannot be modified through this endpoint`,
        });
      } else if (!allowed.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `Unknown field "${key}" is not allowed`,
        });
      }
    }

    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'Provide at least one event field to update',
      });
    }
  })
  .transform((data) => {
    const allowed = Object.keys(baseEventFields);
    const clean = {};
    for (const key of allowed) {
      if (key in data && data[key] !== undefined) {
        clean[key] = data[key];
      }
    }
    return clean;
  });

export const cancelEventSchema = z.object({
  reason: z
    .string({ error: 'Cancellation reason must be text' })
    .trim()
    .max(500, 'Cancellation reason cannot exceed 500 characters')
    .optional(),
});

export const eventIdParamSchema = z.object({
  eventId: z.string().regex(OBJECT_ID_PATTERN, 'Invalid event ID format'),
});

export const listPublicEventsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  mode: z.enum(EVENT_MODES).optional(),
  date: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date filter')
    .optional(),
  from: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid from date filter')
    .optional(),
  to: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid to date filter')
    .optional(),
  sort: z.enum(['upcoming', 'recent', 'deadline', 'popular']).optional().default('upcoming'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(9),
});

export const listOrganizerEventsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(EVENT_STATUSES).optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  sort: z.enum(['recent', 'upcoming', 'popular', 'deadline']).optional().default('recent'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});
