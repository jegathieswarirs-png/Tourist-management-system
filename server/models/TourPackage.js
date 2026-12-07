import mongoose from 'mongoose';

const tourPackageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    destinations: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TouristPlace',
      required: true
    }],
    durationDays: { type: Number, required: true, min: 1, max: 365 },
    price: { type: Number, required: true, min: 0 },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      default: 'USD'
    },
    maxGroupSize: { type: Number, min: 1, max: 1000, default: 12 },
    imageUrl: { type: String, trim: true, maxlength: 2048, default: '' }
  },
  { timestamps: true }
);

tourPackageSchema.path('destinations').validate(
  (destinations) => destinations.length > 0,
  'At least one destination is required.'
);

export default mongoose.model('TourPackage', tourPackageSchema);
