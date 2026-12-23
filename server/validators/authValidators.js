import { z } from 'zod';
import { YEAR_OF_STUDY_OPTIONS } from '../models/User.js';
import {
  getPasswordByteLength,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
} from '../utils/passwordUtils.js';

const emailField = z
  .string({ error: 'Email address is required' })
  .trim()
  .toLowerCase()
  .min(1, 'Email address is required')
  .max(254, 'Email address cannot exceed 254 characters')
  .pipe(z.email('Please provide a valid email address'));

export const strongPasswordField = z
  .string({ error: 'Password is required' })
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  .refine(
    (value) => getPasswordByteLength(value) <= MAX_PASSWORD_BYTES,
    `Password cannot exceed ${MAX_PASSWORD_BYTES} bytes`,
  )
  .refine((value) => /[a-z]/.test(value), 'Password must include at least one lowercase letter')
  .refine((value) => /[A-Z]/.test(value), 'Password must include at least one uppercase letter')
  .refine((value) => /\d/.test(value), 'Password must include at least one number')
  .refine(
    (value) => /[^A-Za-z0-9]/.test(value),
    'Password must include at least one special character',
  );

export const registerSchema = z
  .object({
    fullName: z
      .string({ error: 'Full name is required' })
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    email: emailField,
    password: strongPasswordField,
    confirmPassword: z.string({ error: 'Please confirm your password' }),
    college: z
      .string({ error: 'College name is required' })
      .trim()
      .min(2, 'College name must be at least 2 characters')
      .max(160, 'College name cannot exceed 160 characters'),
    course: z
      .string({ error: 'Course is required' })
      .trim()
      .min(2, 'Course must be at least 2 characters')
      .max(120, 'Course cannot exceed 120 characters'),
    yearOfStudy: z.enum(YEAR_OF_STUDY_OPTIONS, {
      error: 'Please select a valid year of study',
    }),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if ('role' in data) {
      ctx.addIssue({
        code: 'custom',
        path: ['role'],
        message: 'Role cannot be specified during public registration',
      });
    }
    if ('accountStatus' in data) {
      ctx.addIssue({
        code: 'custom',
        path: ['accountStatus'],
        message: 'Account status cannot be specified during public registration',
      });
    }
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Passwords do not match',
      });
    }
  })
  .transform(({ fullName, email, password, college, course, yearOfStudy }) => ({
    fullName,
    email,
    password,
    college,
    course,
    yearOfStudy,
  }));

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string({ error: 'Password is required' })
    .min(1, 'Password is required')
    .refine(
      (value) => getPasswordByteLength(value) <= MAX_PASSWORD_BYTES,
      `Password cannot exceed ${MAX_PASSWORD_BYTES} bytes`,
    ),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordParamsSchema = z.object({
  token: z
    .string({ error: 'Reset token is required' })
    .trim()
    .min(20, 'Invalid reset token'),
});

export const resetPasswordSchema = z
  .object({
    password: strongPasswordField,
    confirmPassword: z.string({ error: 'Please confirm your new password' }),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Passwords do not match',
      });
    }
  });
