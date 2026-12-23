import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

export const USER_ROLES = Object.freeze(['student', 'organizer', 'admin']);
export const ACCOUNT_STATUSES = Object.freeze(['active', 'suspended']);
export const YEAR_OF_STUDY_OPTIONS = Object.freeze([
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
  'Postgraduate',
  'Not Applicable',
]);

export const MAX_BIO_LENGTH = 300;
export const MAX_PROFILE_TAGS = 15;
export const MAX_TAG_LENGTH = 40;

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

export const normalizeTagList = (values) => {
  if (!Array.isArray(values)) {
    return [];
  }
  const seen = new Set();
  const result = [];
  for (const item of values) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim().replace(/\s+/g, ' ');
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
};

const isValidOptionalHttpsUrl = (value) => {
  if (!value) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && parsed.hostname.includes('.');
  } catch {
    return false;
  }
};

const resolveSaltRounds = () => {
  const parsed = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
  if (Number.isInteger(parsed) && parsed >= 4 && parsed <= 15) {
    return parsed;
  }
  return 12;
};

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, 'Email address cannot exceed 254 characters'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Invalid user role',
      },
      default: 'student',
      index: true,
    },
    college: {
      type: String,
      trim: true,
      maxlength: [160, 'College name cannot exceed 160 characters'],
      default: '',
    },
    course: {
      type: String,
      trim: true,
      maxlength: [120, 'Course name cannot exceed 120 characters'],
      default: '',
    },
    yearOfStudy: {
      type: String,
      enum: {
        values: YEAR_OF_STUDY_OPTIONS,
        message: 'Invalid year of study',
      },
      default: 'Not Applicable',
    },
    profileImage: {
      type: String,
      trim: true,
      default: null,
    },
    profileImagePublicId: {
      type: String,
      trim: true,
      default: null,
      select: false,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [MAX_BIO_LENGTH, `Bio cannot exceed ${MAX_BIO_LENGTH} characters`],
      default: '',
    },
    skills: {
      type: [String],
      default: [],
      set: normalizeTagList,
      validate: [
        {
          validator: (arr) => Array.isArray(arr) && arr.length <= MAX_PROFILE_TAGS,
          message: `You can add up to ${MAX_PROFILE_TAGS} unique skills`,
        },
        {
          validator: (arr) => arr.every((tag) => tag.length >= 1 && tag.length <= MAX_TAG_LENGTH),
          message: `Each skill must be between 1 and ${MAX_TAG_LENGTH} characters`,
        },
      ],
    },
    interests: {
      type: [String],
      default: [],
      set: normalizeTagList,
      validate: [
        {
          validator: (arr) => Array.isArray(arr) && arr.length <= MAX_PROFILE_TAGS,
          message: `You can add up to ${MAX_PROFILE_TAGS} unique interests`,
        },
        {
          validator: (arr) => arr.every((tag) => tag.length >= 1 && tag.length <= MAX_TAG_LENGTH),
          message: `Each interest must be between 1 and ${MAX_TAG_LENGTH} characters`,
        },
      ],
    },
    linkedinUrl: {
      type: String,
      trim: true,
      maxlength: [300, 'LinkedIn URL cannot exceed 300 characters'],
      default: '',
      validate: {
        validator: isValidOptionalHttpsUrl,
        message: 'LinkedIn URL must be a valid HTTPS URL',
      },
    },
    githubUrl: {
      type: String,
      trim: true,
      maxlength: [300, 'GitHub URL cannot exceed 300 characters'],
      default: '',
      validate: {
        validator: isValidOptionalHttpsUrl,
        message: 'GitHub URL must be a valid HTTPS URL',
      },
    },
    portfolioUrl: {
      type: String,
      trim: true,
      maxlength: [300, 'Portfolio URL cannot exceed 300 characters'],
      default: '',
      validate: {
        validator: isValidOptionalHttpsUrl,
        message: 'Portfolio URL must be a valid HTTPS URL',
      },
    },
    profileUpdatedAt: {
      type: Date,
      default: null,
    },
    accountStatus: {
      type: String,
      enum: {
        values: ACCOUNT_STATUSES,
        message: 'Invalid account status',
      },
      default: 'active',
      index: true,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.profileImagePublicId;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.profileImagePublicId;
        delete ret.__v;
        return ret;
      },
    },
  },
);

userSchema.pre('save', async function hashPasswordIfPlain() {
  if (this.isModified('email') && typeof this.email === 'string') {
    this.email = this.email.trim().toLowerCase();
  }

  if (this.isModified('passwordHash') && this.passwordHash) {
    if (!BCRYPT_HASH_PATTERN.test(this.passwordHash)) {
      if (Buffer.byteLength(this.passwordHash, 'utf8') > 72) {
        throw new Error('Password cannot exceed 72 bytes');
      }
      this.passwordHash = await bcrypt.hash(this.passwordHash, resolveSaltRounds());
    }
  }
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  if (!candidatePassword || !this.passwordHash) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    email: this.email,
    role: this.role,
    college: this.college,
    course: this.course,
    yearOfStudy: this.yearOfStudy,
    profileImage: this.profileImage,
    bio: this.bio || '',
    skills: Array.isArray(this.skills) ? this.skills : [],
    interests: Array.isArray(this.interests) ? this.interests : [],
    linkedinUrl: this.linkedinUrl || '',
    githubUrl: this.githubUrl || '',
    portfolioUrl: this.portfolioUrl || '',
    accountStatus: this.accountStatus,
    profileUpdatedAt: this.profileUpdatedAt || null,
    passwordChangedAt: this.passwordChangedAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
