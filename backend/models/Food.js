import mongoose from 'mongoose';

export const FOOD_CATEGORIES = [
  'Cooked Meals',
  'Fresh Produce',
  'Bakery & Bread',
  'Fruits',
  'Dairy & Eggs',
  'Packaged Goods',
];

export const FOOD_STATUSES = [
  'Available',
  'Requested',
  'Reserved',
  'Collected',
  'Expired',
  'Cancelled',
];

export const STORAGE_CONDITIONS = [
  'Room Temperature',
  'Refrigerated (Below 4°C)',
  'Frozen',
  'Hot / Warm',
];

const foodSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      maxlength: [150, 'Food name cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Food category is required'],
      enum: {
        values: FOOD_CATEGORIES,
        message: 'Invalid food category',
      },
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    initialQuantity: {
      type: Number,
      min: [0, 'Initial quantity cannot be negative'],
    },
    unit: {
      type: String,
      required: [true, 'Unit is required (e.g., Meal Boxes, kg, Packs)'],
      trim: true,
      maxlength: [50, 'Unit cannot exceed 50 characters'],
    },
    preparedDate: {
      type: Date,
      required: [true, 'Preparation date is required'],
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
      maxlength: [300, 'Pickup location cannot exceed 300 characters'],
    },
    coordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    storageCondition: {
      type: String,
      enum: {
        values: STORAGE_CONDITIONS,
        message: 'Invalid storage condition',
      },
      default: 'Room Temperature',
    },
    packagingType: {
      type: String,
      trim: true,
      maxlength: [120, 'Packaging type cannot exceed 120 characters'],
      default: 'Sealed Food-Grade Container',
    },
    allergens: {
      type: String,
      trim: true,
      maxlength: [200, 'Allergens info cannot exceed 200 characters'],
      default: 'None declared',
    },
    safetyNotes: {
      type: String,
      trim: true,
      maxlength: [400, 'Safety notes cannot exceed 400 characters'],
      default: '',
    },
    image: {
      url: {
        type: String,
        default: '',
      },
      publicId: {
        type: String,
        default: '',
      },
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Donor ID is required'],
    },
    status: {
      type: String,
      enum: {
        values: FOOD_STATUSES,
        message: 'Invalid food availability status',
      },
      default: 'Available',
    },
    expiryReminderSent: {
      type: Boolean,
      default: false,
    },
    isFlagged: {
      type: Boolean,
      default: false,
    },
    reportCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

foodSchema.pre('save', function setInitialQty(next) {
  if (this.isNew && (this.initialQuantity === undefined || this.initialQuantity === null)) {
    this.initialQuantity = this.quantity;
  }
  next();
});

foodSchema.index({ status: 1, category: 1, expiryDate: 1 });
foodSchema.index({ donor: 1, createdAt: -1 });
foodSchema.index({ isFlagged: 1, status: 1 });

foodSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Food = mongoose.model('Food', foodSchema);
export default Food;
