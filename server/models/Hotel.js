import mongoose from 'mongoose';

const hotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TouristPlace',
      required: true
    },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    starRating: { type: Number, required: true, min: 1, max: 5 },
    pricePerNight: { type: Number, required: true, min: 0, max: 100000000 },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      default: 'USD'
    },
    amenities: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      default: []
    },
    contactPhone: { type: String, trim: true, maxlength: 40, default: '' },
    website: { type: String, trim: true, maxlength: 2048, default: '' },
    imageUrl: { type: String, trim: true, maxlength: 2048, default: '' }
  },
  { timestamps: true }
);

hotelSchema.path('amenities').validate(
  (amenities) => amenities.length <= 20,
  'A hotel can have at most 20 amenities.'
);

export default mongoose.model('Hotel', hotelSchema);
