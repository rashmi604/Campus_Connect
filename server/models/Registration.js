import mongoose from 'mongoose';

export const REGISTRATION_STATUSES = Object.freeze(['Confirmed', 'Cancelled']);
export const ATTENDANCE_STATUSES = Object.freeze(['Not Checked In', 'Checked In']);

const registrationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
      index: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required'],
      index: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    registrationStatus: {
      type: String,
      enum: {
        values: REGISTRATION_STATUSES,
        message: 'Invalid registration status',
      },
      default: 'Confirmed',
      index: true,
    },
    attendanceStatus: {
      type: String,
      enum: {
        values: ATTENDANCE_STATUSES,
        message: 'Invalid attendance status',
      },
      default: 'Not Checked In',
      index: true,
    },
    ticketTokenHash: {
      type: String,
      required: [true, 'Ticket token hash is required'],
      select: false,
      index: true,
    },
    ticketVersion: {
      type: Number,
      default: 1,
      min: 1,
      select: false,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    checkedInAt: {
      type: Date,
      default: null,
    },
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.ticketTokenHash;
        delete ret.ticketVersion;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.ticketTokenHash;
        delete ret.ticketVersion;
        delete ret.__v;
        return ret;
      },
    },
  },
);

registrationSchema.index({ student: 1, event: 1 }, { unique: true });
registrationSchema.index({ event: 1, registrationStatus: 1, attendanceStatus: 1 });
registrationSchema.index({ student: 1, registrationStatus: 1, registeredAt: -1 });

export const Registration =
  mongoose.models.Registration || mongoose.model('Registration', registrationSchema);
