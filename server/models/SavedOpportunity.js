import mongoose from 'mongoose';

const savedOpportunitySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
      index: true,
    },
    opportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Opportunity',
      required: [true, 'Opportunity reference is required'],
      index: true,
    },
    savedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

savedOpportunitySchema.index({ student: 1, opportunity: 1 }, { unique: true });
savedOpportunitySchema.index({ student: 1, savedAt: -1 });

export const SavedOpportunity =
  mongoose.models.SavedOpportunity ||
  mongoose.model('SavedOpportunity', savedOpportunitySchema);
