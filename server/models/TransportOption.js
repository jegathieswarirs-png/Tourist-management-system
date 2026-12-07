import mongoose from 'mongoose';

const transportOptionSchema = new mongoose.Schema(
  {
    mode: {
      type: String,
      required: true,
      enum: ['bus', 'train', 'flight', 'ferry', 'metro', 'taxi', 'other']
    },
    provider: { type: String, required: true, trim: true, maxlength: 120 },
    origin: { type: String, required: true, trim: true, maxlength: 120 },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TouristPlace',
      required: true
    },
    estimatedDuration: { type: String, trim: true, maxlength: 100, default: '' },
    estimatedPrice: { type: Number, min: 0, max: 100000000, default: null },
    currency: {
      type: String,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      default: 'USD'
    },
    schedule: { type: String, trim: true, maxlength: 500, default: '' },
    bookingUrl: { type: String, trim: true, maxlength: 2048, default: '' },
    contactPhone: { type: String, trim: true, maxlength: 40, default: '' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' }
  },
  { timestamps: true }
);

export default mongoose.model('TransportOption', transportOptionSchema);
