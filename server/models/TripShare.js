import mongoose from 'mongoose';

const tripShareSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    tokenHash: { type: String, required: true, unique: true },
    revokedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export default mongoose.model('TripShare', tripShareSchema);
