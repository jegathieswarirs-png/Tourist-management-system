import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import TourPackage from '../models/TourPackage.js';
import { validateBookingInput } from '../utils/bookingValidation.js';

export async function createBooking(request, response) {
  const { errors, values } = validateBookingInput(request.body);
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the booking details.', errors });
  }

  const tourPackage = await TourPackage.findById(values.tourPackageId);
  if (!tourPackage) {
    return response.status(404).json({ message: 'Tour package was not found.' });
  }
  if (values.travelers > tourPackage.maxGroupSize) {
    return response.status(400).json({
      message: `This package allows up to ${tourPackage.maxGroupSize} travelers per booking.`
    });
  }

  const booking = await Booking.create({
    user: request.auth.id,
    tourPackage: tourPackage._id,
    packageTitle: tourPackage.title,
    startDate: values.startDate,
    travelers: values.travelers,
    pricePerTraveler: tourPackage.price,
    totalPrice: Number((tourPackage.price * values.travelers).toFixed(2)),
    currency: tourPackage.currency,
    specialRequests: values.specialRequests
  });

  return response.status(201).json({ data: booking });
}

export async function listUserBookings(request, response) {
  const bookings = await Booking.find({ user: request.auth.id })
    .populate('tourPackage', 'title destinations durationDays')
    .sort({ createdAt: -1 });
  return response.json({ data: bookings });
}

export async function cancelBooking(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Booking ID is invalid.' });
  }

  const booking = await Booking.findOne({
    _id: request.params.id,
    user: request.auth.id
  });
  if (!booking) {
    return response.status(404).json({ message: 'Booking was not found.' });
  }
  if (booking.status !== 'pending') {
    return response.status(409).json({ message: 'Only pending bookings can be cancelled.' });
  }

  booking.status = 'cancelled';
  await booking.save();
  return response.json({ data: booking, message: 'Booking request cancelled.' });
}
