import { z } from 'zod';
import {
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_MODERATION_STATUSES,
  OPPORTUNITY_MODES,
  OPPORTUNITY_PUBLICATION_STATUSES,
  OPPORTUNITY_TYPES,
} from '../models/Opportunity.js';

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

const httpsUrlSchema = z
  .string({ error: 'URL must be a string' })
  .trim()
  .max(500, { error: 'URL cannot exceed 500 characters' })
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return (
          parsed.protocol === 'https:' &&
          Boolean(parsed.hostname) &&
          parsed.hostname.includes('.')
        );
      } catch {
        return false;
      }
    },
    { error: 'Please provide a valid HTTPS URL.' },
  );

const optionalHttpsUrlSchema = z
  .string({ error: 'URL must be a string' })
  .trim()
  .max(500, { error: 'URL cannot exceed 500 characters' })
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return (
          parsed.protocol === 'https:' &&
          Boolean(parsed.hostname) &&
          parsed.hostname.includes('.')
        );
      } catch {
        return false;
      }
    },
    { error: 'Please provide a valid HTTPS URL.' },
  )
  .optional()
  .nullable();

const isoDateSchema = z
  .union([z.string(), z.date()])
  .transform((val) => (val instanceof Date ? val : new Date(val)))
  .refine((date) => !Number.isNaN(date.getTime()), {
    error: 'Please provide a valid date.',
  });

const optionalIsoDateSchema = z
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

const skillsArraySchema = z
  .array(z.string().trim().min(1).max(40))
  .max(15, { error: 'You can add up to 15 required skills.' })
  .optional();

export const opportunityIdParamSchema = z.object({
  opportunityId: z
    .string({ error: 'Opportunity ID is required.' })
    .regex(OBJECT_ID_PATTERN, { error: 'Invalid opportunity ID.' }),
});

const opportunityBaseObject = {
  title: z
    .string({ error: 'Opportunity title is required.' })
    .trim()
    .min(3, { error: 'Title must be at least 3 characters.' })
    .max(140, { error: 'Title cannot exceed 140 characters.' }),
  shortDescription: z
    .string()
    .trim()
    .max(260, { error: 'Short description cannot exceed 260 characters.' })
    .optional(),
  description: z
    .string({ error: 'Description is required.' })
    .trim()
    .min(20, { error: 'Description must be at least 20 characters.' })
    .max(5000, { error: 'Description cannot exceed 5000 characters.' }),
  category: z.enum(OPPORTUNITY_CATEGORIES, { error: 'Invalid opportunity category.' }),
  organization: z
    .string({ error: 'Organization name is required.' })
    .trim()
    .min(2, { error: 'Organization name must be at least 2 characters.' })
    .max(120, { error: 'Organization name cannot exceed 120 characters.' }),
  organizationLogo: optionalHttpsUrlSchema,
  opportunityType: z.enum(OPPORTUNITY_TYPES, { error: 'Invalid opportunity type.' }).optional(),
  location: z
    .string()
    .trim()
    .max(160, { error: 'Location cannot exceed 160 characters.' })
    .optional(),
  mode: z.enum(OPPORTUNITY_MODES, { error: 'Invalid opportunity mode.' }),
  applicationUrl: httpsUrlSchema,
  applicationDeadline: isoDateSchema,
  startDate: optionalIsoDateSchema,
  endDate: optionalIsoDateSchema,
  eligibility: z
    .string()
    .trim()
    .max(600, { error: 'Eligibility cannot exceed 600 characters.' })
    .optional(),
  requiredSkills: skillsArraySchema,
  compensation: z
    .string()
    .trim()
    .max(120, { error: 'Compensation cannot exceed 120 characters.' })
    .optional(),
  publicationStatus: z.enum(['Draft', 'Published']).optional(),
  featured: z.boolean().optional(),
};

export const createOpportunitySchema = z
  .object(opportunityBaseObject)
  .strict({ error: 'Unexpected fields provided.' })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && data.endDate <= data.startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date must be after start date.',
      });
    }
  });

export const updateOpportunitySchema = z
  .object({
    title: opportunityBaseObject.title.optional(),
    shortDescription: opportunityBaseObject.shortDescription,
    description: opportunityBaseObject.description.optional(),
    category: opportunityBaseObject.category.optional(),
    organization: opportunityBaseObject.organization.optional(),
    organizationLogo: opportunityBaseObject.organizationLogo,
    opportunityType: opportunityBaseObject.opportunityType,
    location: opportunityBaseObject.location,
    mode: opportunityBaseObject.mode.optional(),
    applicationUrl: httpsUrlSchema.optional(),
    applicationDeadline: isoDateSchema.optional(),
    startDate: optionalIsoDateSchema,
    endDate: optionalIsoDateSchema,
    eligibility: opportunityBaseObject.eligibility,
    requiredSkills: skillsArraySchema,
    compensation: opportunityBaseObject.compensation,
    publicationStatus: z.enum(OPPORTUNITY_PUBLICATION_STATUSES).optional(),
    featured: z.boolean().optional(),
  })
  .strict({ error: 'Unexpected or protected fields provided.' });

export const listPublicOpportunitiesQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(OPPORTUNITY_CATEGORIES).optional(),
  type: z.enum(OPPORTUNITY_TYPES).optional(),
  mode: z.enum(OPPORTUNITY_MODES).optional(),
  location: z.string().trim().max(100).optional(),
  deadline: z.enum(['week', 'month', 'upcoming']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['deadline', 'recent', 'featured']).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export const listManagedOpportunitiesQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(OPPORTUNITY_CATEGORIES).optional(),
  moderationStatus: z.enum(OPPORTUNITY_MODERATION_STATUSES).optional(),
  publicationStatus: z.enum(OPPORTUNITY_PUBLICATION_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export const listSavedOpportunitiesQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(OPPORTUNITY_CATEGORIES).optional(),
  mode: z.enum(OPPORTUNITY_MODES).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});
