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

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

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
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.passwordHash;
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
    accountStatus: this.accountStatus,
    passwordChangedAt: this.passwordChangedAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
