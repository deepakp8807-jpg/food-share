import mongoose from 'mongoose';

export const REQUEST_STATUSES = [
  'Pending',
  'Accepted',
  'Rejected',
  'Collected',
  'Cancelled',
];

const foodRequestSchema = new mongoose.Schema(
  {
    food: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Food',
      required: [true, 'Food item reference is required'],
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Receiver reference is required'],
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Donor reference is required'],
    },
    quantityRequested: {
      type: Number,
      required: [true, 'Requested quantity is required'],
      min: [1, 'Requested quantity must be at least 1'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
      default: '',
    },
    pickupTime: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: REQUEST_STATUSES,
        message: 'Invalid request status',
      },
      default: 'Pending',
    },
  },
  {
    timestamps: true,
  }
);

foodRequestSchema.index({ food: 1, receiver: 1, status: 1 });
foodRequestSchema.index({ donor: 1, status: 1 });
foodRequestSchema.index({ receiver: 1, createdAt: -1 });

foodRequestSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const FoodRequest = mongoose.model('FoodRequest', foodRequestSchema);
export default FoodRequest;
