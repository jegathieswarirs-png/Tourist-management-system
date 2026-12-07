import { createHash, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import TripShare from '../models/TripShare.js';

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function listTripShares(request, response) {
  const shares = await TripShare.find({ user: request.auth.id, revokedAt: null })
    .populate('booking', 'packageTitle startDate status')
    .sort({ createdAt: -1 });
  return response.json({
    data: shares
      .filter((share) => share.booking)
      .map((share) => ({
        id: share._id,
        bookingId: share.booking._id,
        packageTitle: share.booking.packageTitle,
        startDate: share.booking.startDate,
        status: share.booking.status,
        createdAt: share.createdAt
      }))
  });
}

export async function createTripShare(request, response) {
  const { bookingId } = request.params;
  if (!mongoose.isValidObjectId(bookingId)) {
    return response.status(400).json({ message: 'Booking ID is invalid.' });
  }

  const booking = await Booking.findOne({ _id: bookingId, user: request.auth.id });
  if (!booking) {
    return response.status(404).json({ message: 'Booking was not found.' });
  }

  const existingShare = await TripShare.exists({
    user: request.auth.id,
    booking: booking._id,
    revokedAt: null
  });
  if (existingShare) {
    return response.status(409).json({
      message: 'This booking already has an active share link. Revoke it before creating another.'
    });
  }

  const token = randomBytes(32).toString('base64url');
  const share = await TripShare.create({
    user: request.auth.id,
    booking: booking._id,
    tokenHash: hashToken(token)
  });

  return response.status(201).json({
    data: {
      id: share._id,
      bookingId: booking._id,
      shareUrl: `/shared-trips/${token}`,
      createdAt: share.createdAt
    },
    message: 'Share link created. Copy and save it now; it will not be shown again.'
  });
}

export async function revokeTripShare(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Share ID is invalid.' });
  }

  const share = await TripShare.findOneAndUpdate(
    { _id: request.params.id, user: request.auth.id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!share) {
    return response.status(404).json({ message: 'Active share link was not found.' });
  }

  return response.json({ message: 'Share link revoked.' });
}

export async function getSharedTrip(request, response) {
  const { token } = request.params;
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return response.status(404).json({ message: 'This trip link is invalid or has been revoked.' });
  }

  const share = await TripShare.findOne({
    tokenHash: hashToken(token),
    revokedAt: null
  }).populate({
    path: 'booking',
    select: 'packageTitle startDate travelers status tourPackage',
    populate: {
      path: 'tourPackage',
      select: 'title destinations',
      populate: { path: 'destinations', select: 'name city country' }
    }
  });

  if (!share?.booking) {
    return response.status(404).json({ message: 'This trip link is invalid or has been revoked.' });
  }

  const booking = share.booking;
  const tourPackage = booking.tourPackage;
  const destinations = tourPackage?.destinations || [];
  return response.json({
    data: {
      packageTitle: booking.packageTitle,
      startDate: booking.startDate,
      travelers: booking.travelers,
      status: booking.status,
      destinations: destinations.map(({ name, city, country }) => ({ name, city, country }))
    }
  });
}
