import mongoose from 'mongoose';

const touristPlaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    country: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    imageUrl: { type: String, trim: true, default: '' },
    bestTimeToVisit: { type: String, trim: true, maxlength: 100, default: '' },
    latitude: { type: Number, min: -90, max: 90, default: null },
    longitude: { type: Number, min: -180, max: 180, default: null }
  },
  { timestamps: true }
);

export default mongoose.model('TouristPlace', touristPlaceSchema);
