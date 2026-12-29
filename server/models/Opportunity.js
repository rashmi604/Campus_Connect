import mongoose from 'mongoose';
import { normalizeTagList } from './User.js';

export const OPPORTUNITY_CATEGORIES = Object.freeze([
  'Internship',
  'Hackathon',
  'Workshop',
  'Competition',
  'Scholarship',
  'Training',
  'Other',
]);

export const OPPORTUNITY_MODES = Object.freeze(['Online', 'Offline', 'Hybrid']);

export const OPPORTUNITY_PUBLICATION_STATUSES = Object.freeze([
  'Draft',
  'Published',
  'Closed',
  'Archived',
]);

export const OPPORTUNITY_MODERATION_STATUSES = Object.freeze([
  'Pending',
  'Approved',
  'Rejected',
]);

export const OPPORTUNITY_TYPES = Object.freeze([
  'Full-Time',
  'Part-Time',
  'Summer',
  'Winter',
  'Remote Fellowship',
  'Campus Program',
  'Competition Entry',
  'Grant',
  'Short Course',
  'Other',
]);

const isValidHttpsUrl = (value) => {
  if (!value) return false;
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
};

const isValidOptionalHttpsUrl = (value) => {
  if (!value) return true;
  return isValidHttpsUrl(value);
};

const opportunitySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Opportunity title is required'],
      trim: true,
      minlength: [3, 'Opportunity title must be at least 3 characters'],
      maxlength: [140, 'Opportunity title cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Opportunity slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: [260, 'Short description cannot exceed 260 characters'],
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Opportunity description is required'],
      trim: true,
      minlength: [20, 'Opportunity description must be at least 20 characters'],
      maxlength: [5000, 'Opportunity description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Opportunity category is required'],
      enum: {
        values: OPPORTUNITY_CATEGORIES,
        message: 'Invalid opportunity category',
      },
      index: true,
    },
    organization: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      minlength: [2, 'Organization name must be at least 2 characters'],
      maxlength: [120, 'Organization name cannot exceed 120 characters'],
      index: true,
    },
    organizationLogo: {
      type: String,
      trim: true,
      maxlength: [500, 'Organization logo URL cannot exceed 500 characters'],
      default: null,
      validate: {
        validator: isValidOptionalHttpsUrl,
        message: 'Organization logo must be a valid HTTPS URL',
      },
    },
    opportunityType: {
      type: String,
      trim: true,
      enum: {
        values: OPPORTUNITY_TYPES,
        message: 'Invalid opportunity type',
      },
      default: 'Other',
      index: true,
    },
    location: {
      type: String,
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
      default: 'Remote',
    },
    mode: {
      type: String,
      required: [true, 'Opportunity mode is required'],
      enum: {
        values: OPPORTUNITY_MODES,
        message: 'Invalid opportunity mode',
      },
      index: true,
    },
    applicationUrl: {
      type: String,
      required: [true, 'Application URL is required'],
      trim: true,
      maxlength: [500, 'Application URL cannot exceed 500 characters'],
      validate: {
        validator: isValidHttpsUrl,
        message: 'Application URL must be a valid HTTPS URL',
      },
    },
    applicationDeadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
      index: true,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    eligibility: {
      type: String,
      trim: true,
      maxlength: [600, 'Eligibility cannot exceed 600 characters'],
      default: 'Open to all enrolled students',
    },
    requiredSkills: {
      type: [String],
      default: [],
      set: normalizeTagList,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 15,
        message: 'You can specify up to 15 required skills',
      },
    },
    compensation: {
      type: String,
      trim: true,
      maxlength: [120, 'Compensation cannot exceed 120 characters'],
      default: '',
    },
    bannerImage: {
      type: String,
      trim: true,
      default: null,
    },
    bannerImagePublicId: {
      type: String,
      trim: true,
      default: null,
      select: false,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Opportunity owner is required'],
      index: true,
    },
    moderationStatus: {
      type: String,
      enum: {
        values: OPPORTUNITY_MODERATION_STATUSES,
        message: 'Invalid moderation status',
      },
      default: 'Pending',
      index: true,
    },
    moderationReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Moderation reason cannot exceed 500 characters'],
      default: '',
    },
    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    moderatedAt: {
      type: Date,
      default: null,
    },
    publicationStatus: {
      type: String,
      enum: {
        values: OPPORTUNITY_PUBLICATION_STATUSES,
        message: 'Invalid publication status',
      },
      default: 'Draft',
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.bannerImagePublicId;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.bannerImagePublicId;
        delete ret.__v;
        return ret;
      },
    },
  },
);

opportunitySchema.pre('validate', function validateDates() {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    this.invalidate('endDate', 'End date must be after start date');
  }
});

opportunitySchema.index({
  moderationStatus: 1,
  publicationStatus: 1,
  applicationDeadline: 1,
});
opportunitySchema.index({
  moderationStatus: 1,
  publicationStatus: 1,
  category: 1,
  featured: -1,
  applicationDeadline: 1,
});
opportunitySchema.index({ postedBy: 1, createdAt: -1 });
opportunitySchema.index({
  title: 'text',
  organization: 'text',
  shortDescription: 'text',
  description: 'text',
  requiredSkills: 'text',
});

export const Opportunity =
  mongoose.models.Opportunity || mongoose.model('Opportunity', opportunitySchema);
