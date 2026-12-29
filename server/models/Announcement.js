import mongoose from 'mongoose';

export const ANNOUNCEMENT_CATEGORIES = Object.freeze([
  'General',
  'Academic',
  'Events',
  'Opportunities',
  'Maintenance',
  'Policy',
]);

export const ANNOUNCEMENT_AUDIENCES = Object.freeze(['All', 'Students', 'Organizers']);

export const ANNOUNCEMENT_PRIORITIES = Object.freeze(['Normal', 'Important', 'Urgent']);

export const ANNOUNCEMENT_STATUSES = Object.freeze(['Draft', 'Published', 'Archived']);

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      minlength: [4, 'Announcement title must be at least 4 characters'],
      maxlength: [160, 'Announcement title cannot exceed 160 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Announcement slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    summary: {
      type: String,
      trim: true,
      maxlength: [280, 'Summary cannot exceed 280 characters'],
      default: '',
    },
    content: {
      type: String,
      required: [true, 'Announcement content is required'],
      trim: true,
      minlength: [10, 'Announcement content must be at least 10 characters'],
      maxlength: [8000, 'Announcement content cannot exceed 8000 characters'],
    },
    category: {
      type: String,
      enum: {
        values: ANNOUNCEMENT_CATEGORIES,
        message: 'Invalid announcement category',
      },
      default: 'General',
      index: true,
    },
    audience: {
      type: String,
      enum: {
        values: ANNOUNCEMENT_AUDIENCES,
        message: 'Invalid announcement audience',
      },
      default: 'All',
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: ANNOUNCEMENT_PRIORITIES,
        message: 'Invalid announcement priority',
      },
      default: 'Normal',
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ANNOUNCEMENT_STATUSES,
        message: 'Invalid announcement status',
      },
      default: 'Draft',
      index: true,
    },
    publishedAt: {
      type: Date,
      default: null,
      index: true,
    },
    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator reference is required'],
      index: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

announcementSchema.index({ status: 1, audience: 1, publishedAt: -1 });
announcementSchema.index({ status: 1, expiresAt: 1 });

export const Announcement =
  mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);
