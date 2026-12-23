import { z } from 'zod';
import {
  MAX_BIO_LENGTH,
  MAX_PROFILE_TAGS,
  MAX_TAG_LENGTH,
  normalizeTagList,
  YEAR_OF_STUDY_OPTIONS,
} from '../models/User.js';

const PROTECTED_PROFILE_FIELDS = new Set([
  'email',
  'role',
  'accountStatus',
  'password',
  'passwordHash',
  'passwordChangedAt',
  'profileImage',
  'profileImagePublicId',
  'profileUpdatedAt',
  'id',
  '_id',
  'createdAt',
  'updatedAt',
]);

const optionalHttpsUrlField = (label) =>
  z
    .string({ error: `${label} must be a string` })
    .trim()
    .max(300, `${label} cannot exceed 300 characters`)
    .refine((value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return (
          parsed.protocol === 'https:' &&
          Boolean(parsed.hostname) &&
          parsed.hostname.includes('.')
        );
      } catch {
        return false;
      }
    }, `${label} must be a valid HTTPS URL (starting with https://)`);

const tagListField = (label) =>
  z
    .array(
      z
        .string({ error: `Each ${label.toLowerCase()} item must be text` })
        .trim()
        .min(1, `${label} items cannot be empty`)
        .max(
          MAX_TAG_LENGTH,
          `Each ${label.toLowerCase()} item cannot exceed ${MAX_TAG_LENGTH} characters`,
        ),
      { error: `${label} must be a list of strings` },
    )
    .transform((items) => normalizeTagList(items))
    .refine(
      (items) => items.length <= MAX_PROFILE_TAGS,
      `You can add up to ${MAX_PROFILE_TAGS} unique ${label.toLowerCase()}`,
    );

export const updateStudentProfileSchema = z
  .object({
    fullName: z
      .string({ error: 'Full name must be text' })
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters')
      .optional(),
    college: z
      .string({ error: 'College name must be text' })
      .trim()
      .min(2, 'College name must be at least 2 characters')
      .max(160, 'College name cannot exceed 160 characters')
      .optional(),
    course: z
      .string({ error: 'Course must be text' })
      .trim()
      .min(2, 'Course must be at least 2 characters')
      .max(120, 'Course cannot exceed 120 characters')
      .optional(),
    yearOfStudy: z
      .enum(YEAR_OF_STUDY_OPTIONS, {
        error: 'Please select a valid year of study',
      })
      .optional(),
    bio: z
      .string({ error: 'Bio must be text' })
      .trim()
      .max(MAX_BIO_LENGTH, `Bio cannot exceed ${MAX_BIO_LENGTH} characters`)
      .optional(),
    skills: tagListField('Skills').optional(),
    interests: tagListField('Interests').optional(),
    linkedinUrl: optionalHttpsUrlField('LinkedIn URL').optional(),
    githubUrl: optionalHttpsUrlField('GitHub URL').optional(),
    portfolioUrl: optionalHttpsUrlField('Portfolio URL').optional(),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const allowedKeys = new Set([
      'fullName',
      'college',
      'course',
      'yearOfStudy',
      'bio',
      'skills',
      'interests',
      'linkedinUrl',
      'githubUrl',
      'portfolioUrl',
    ]);

    for (const key of Object.keys(data)) {
      if (PROTECTED_PROFILE_FIELDS.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `Field "${key}" cannot be modified through profile updates`,
        });
      } else if (!allowedKeys.has(key)) {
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
        message: 'Provide at least one profile field to update',
      });
    }
  })
  .transform((data) => {
    const clean = {};
    const fields = [
      'fullName',
      'college',
      'course',
      'yearOfStudy',
      'bio',
      'skills',
      'interests',
      'linkedinUrl',
      'githubUrl',
      'portfolioUrl',
    ];
    for (const key of fields) {
      if (key in data && data[key] !== undefined) {
        clean[key] = data[key];
      }
    }
    return clean;
  });
