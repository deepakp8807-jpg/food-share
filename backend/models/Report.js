import mongoose from 'mongoose';

export const REPORT_REASONS = [
  'Unsafe Food',
  'Expired',
  'Inappropriate Content',
  'Misleading Details',
  'Other',
];

export const REPORT_STATUSES = ['Open', 'Reviewed', 'Resolved', 'Dismissed'];

const reportSchema = new mongoose.Schema(
  {
    food: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Food',
      required: true,
      index: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      enum: REPORT_REASONS,
      required: true,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    status: {
      type: String,
      enum: REPORT_STATUSES,
      default: 'Open',
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ food: 1, reporter: 1 });

reportSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Report = mongoose.model('Report', reportSchema);
export default Report;
