import mongoose from 'mongoose';
import Booking from '../models/Booking.js';

export async function listAdminBookings(_request, response) {
  const bookings = await Booking.find()
    .populate('user', 'name email')
    .populate('tourPackage', 'title')
    .sort({ createdAt: -1 });
  return response.json({ data: bookings });
}

export async function updateBookingStatus(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Booking ID is invalid.' });
  }

  const { status } = request.body ?? {};
  if (status !== 'confirmed' && status !== 'rejected') {
    return response.status(400).json({
      message: 'Status must be either confirmed or rejected.'
    });
  }

  const booking = await Booking.findOneAndUpdate(
    { _id: request.params.id, status: 'pending' },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true }
  )
    .populate('user', 'name email')
    .populate('tourPackage', 'title');

  if (booking) return response.json({ data: booking });

  const exists = await Booking.exists({ _id: request.params.id });
  if (!exists) {
    return response.status(404).json({ message: 'Booking was not found.' });
  }

  return response.status(409).json({
    message: 'Only pending booking requests can be confirmed or rejected.'
  });
}
