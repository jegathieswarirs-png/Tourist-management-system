import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import TourPackage from '../models/TourPackage.js';
import { validateReviewInput } from '../utils/reviewValidation.js';

export async function listPackageReviews(request, response) {
  const { packageId } = request.params;
  if (!mongoose.isValidObjectId(packageId)) {
    return response.status(400).json({ message: 'Tour package ID is invalid.' });
  }
  if (!(await TourPackage.exists({ _id: packageId }))) {
    return response.status(404).json({ message: 'Tour package was not found.' });
  }

  const [reviews, summary] = await Promise.all([
    Review.find({ tourPackage: packageId })
      .select('user rating comment createdAt')
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(50),
    Review.aggregate([
      { $match: { tourPackage: new mongoose.Types.ObjectId(packageId) } },
      { $group: { _id: null, averageRating: { $avg: '$rating' }, count: { $sum: 1 } } }
    ])
  ]);
  return response.json({
    data: reviews.map((review) => ({
      id: review._id,
      author: review.user?.name || 'Traveler',
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt
    })),
    summary: {
      averageRating: summary[0]?.averageRating || 0,
      count: summary[0]?.count || 0
    }
  });
}

export async function listMyReviews(request, response) {
  const reviews = await Review.find({ user: request.auth.id })
    .populate('booking', 'packageTitle startDate status')
    .sort({ createdAt: -1 });
  return response.json({
    data: reviews.map((review) => ({
      id: review._id,
      bookingId: review.booking?._id,
      packageTitle: review.booking?.packageTitle,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt
    }))
  });
}

export async function createReview(request, response) {
  const { bookingId } = request.params;
  if (!mongoose.isValidObjectId(bookingId)) {
    return response.status(400).json({ message: 'Booking ID is invalid.' });
  }
  const { errors, values } = validateReviewInput(request.body);
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the review details.', errors });
  }

  const booking = await Booking.findOne({ _id: bookingId, user: request.auth.id });
  if (!booking) {
    return response.status(404).json({ message: 'Booking was not found.' });
  }
  if (booking.status !== 'confirmed' || booking.startDate > new Date()) {
    return response.status(409).json({
      message: 'A review can be submitted after a confirmed trip has taken place.'
    });
  }

  const review = await Review.create({
    user: request.auth.id,
    booking: booking._id,
    tourPackage: booking.tourPackage,
    ...values
  });
  return response.status(201).json({
    data: {
      id: review._id,
      bookingId: booking._id,
      packageTitle: booking.packageTitle,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt
    }
  });
}

export async function updateReview(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Review ID is invalid.' });
  }
  const { errors, values } = validateReviewInput(request.body, { partial: true });
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the review details.', errors });
  }

  const review = await Review.findOneAndUpdate(
    { _id: request.params.id, user: request.auth.id },
    { $set: values },
    { returnDocument: 'after', runValidators: true }
  ).populate('booking', 'packageTitle');
  if (!review) {
    return response.status(404).json({ message: 'Review was not found.' });
  }

  return response.json({
    data: {
      id: review._id,
      bookingId: review.booking?._id,
      packageTitle: review.booking?.packageTitle,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt
    }
  });
}

export async function deleteReview(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Review ID is invalid.' });
  }
  const review = await Review.findOneAndDelete({
    _id: request.params.id,
    user: request.auth.id
  });
  if (!review) {
    return response.status(404).json({ message: 'Review was not found.' });
  }
  return response.json({ message: 'Review deleted.' });
}
