import mongoose from 'mongoose';

export const EVENT_CATEGORIES = Object.freeze([
  'Technical',
  'Hackathon',
  'Workshop',
  'Cultural',
  'Sports',
  'Seminar',
  'Competition',
  'Other',
]);

export const EVENT_MODES = Object.freeze(['Offline', 'Online', 'Hybrid']);

export const EVENT_STATUSES = Object.freeze([
  'Draft',
  'Published',
  'Cancelled',
  'Completed',
]);

const isValidOptionalHttpsUrl = (value) => {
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
};

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Event title must be at least 3 characters'],
      maxlength: [140, 'Event title cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Event slug is required'],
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
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [20, 'Event description must be at least 20 characters'],
      maxlength: [5000, 'Event description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      enum: {
        values: EVENT_CATEGORIES,
        message: 'Invalid event category',
      },
      index: true,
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
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Event organizer is required'],
      index: true,
    },
    venue: {
      type: String,
      trim: true,
      maxlength: [240, 'Venue cannot exceed 240 characters'],
      default: '',
    },
    eventMode: {
      type: String,
      required: [true, 'Event mode is required'],
      enum: {
        values: EVENT_MODES,
        message: 'Invalid event mode',
      },
      index: true,
    },
    onlineMeetingUrl: {
      type: String,
      trim: true,
      maxlength: [400, 'Meeting URL cannot exceed 400 characters'],
      default: '',
      validate: {
        validator: isValidOptionalHttpsUrl,
        message: 'Meeting URL must be a valid HTTPS URL',
      },
    },
    startDate: {
      type: Date,
      required: [true, 'Event start date is required'],
      index: true,
    },
    endDate: {
      type: Date,
      required: [true, 'Event end date is required'],
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
      index: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Event capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [100000, 'Capacity cannot exceed 100,000'],
      validate: {
        validator: Number.isInteger,
        message: 'Capacity must be a whole number',
      },
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
      validate: {
        validator: function checkNotOverCapacity(value) {
          return Number.isInteger(value) && value <= this.capacity;
        },
        message: 'Registered count cannot exceed capacity',
      },
    },
    status: {
      type: String,
      enum: {
        values: EVENT_STATUSES,
        message: 'Invalid event status',
      },
      default: 'Draft',
      index: true,
    },
    requirements: {
      type: String,
      trim: true,
      maxlength: [2000, 'Requirements cannot exceed 2000 characters'],
      default: '',
    },
    eligibility: {
      type: String,
      trim: true,
      maxlength: [500, 'Eligibility cannot exceed 500 characters'],
      default: 'Open to all students',
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Contact email cannot exceed 254 characters'],
      default: '',
      match: [/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid contact email'],
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 10,
        message: 'An event can have up to 10 tags',
      },
    },
    cancelledReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Cancellation reason cannot exceed 500 characters'],
      default: '',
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

eventSchema.pre('validate', function validateSchedule() {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    this.invalidate('endDate', 'End date must be after start date');
  }
  if (
    this.registrationDeadline &&
    this.startDate &&
    this.registrationDeadline > this.startDate
  ) {
    this.invalidate(
      'registrationDeadline',
      'Registration deadline cannot be after event start date',
    );
  }
});

eventSchema.index({ status: 1, startDate: 1 });
eventSchema.index({ status: 1, category: 1, startDate: 1 });
eventSchema.index({ organizer: 1, status: 1, createdAt: -1 });
eventSchema.index({ title: 'text', shortDescription: 'text', description: 'text', tags: 'text' });

export const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
