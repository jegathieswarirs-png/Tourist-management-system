import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import TouristPlace from '../models/TouristPlace.js';
import TourPackage from '../models/TourPackage.js';
import User from '../models/User.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let destination;
let tourPackage;
let completedBooking;
let upcomingBooking;
let ownerId;
let otherUserId;
let reviewId;

before(async () => {
  await connectDB();
  destination = await TouristPlace.create({
    name: 'Review Test Destination',
    city: 'Review City',
    country: 'Review Country',
    description: 'Destination used by the review API test.'
  });
  tourPackage = await TourPackage.create({
    title: 'Review Test Package',
    description: 'Package used by the review API test.',
    destinations: [destination._id],
    durationDays: 3,
    price: 180,
    currency: 'USD'
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  const userIds = [ownerId, otherUserId].filter(Boolean);
  if (userIds.length) {
    await Review.deleteMany({ user: { $in: userIds } });
    await Booking.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
  }
  if (tourPackage) await TourPackage.findByIdAndDelete(tourPackage._id);
  if (destination) await TouristPlace.findByIdAndDelete(destination._id);
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await mongoose.disconnect();
});

async function api(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  return { status: response.status, payload: await response.json() };
}

test('confirmed past-trip owners can publish, edit, and remove reviews', async () => {
  assert.equal((await api('/api/reviews/mine')).status, 401);

  const owner = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Review Owner',
      email: `review-owner-${Date.now()}@example.com`,
      password: 'review-owner-test-password'
    }
  });
  assert.equal(owner.status, 201);
  ownerId = owner.payload.user.id;

  const other = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Other Reviewer',
      email: `review-other-${Date.now()}@example.com`,
      password: 'other-review-test-password'
    }
  });
  assert.equal(other.status, 201);
  otherUserId = other.payload.user.id;

  completedBooking = await Booking.create({
    user: ownerId,
    tourPackage: tourPackage._id,
    packageTitle: tourPackage.title,
    startDate: new Date('2020-07-12T00:00:00.000Z'),
    travelers: 1,
    pricePerTraveler: 180,
    totalPrice: 180,
    currency: 'USD',
    status: 'confirmed'
  });
  upcomingBooking = await Booking.create({
    user: ownerId,
    tourPackage: tourPackage._id,
    packageTitle: tourPackage.title,
    startDate: new Date(Date.now() + 86400000 * 10),
    travelers: 1,
    pricePerTraveler: 180,
    totalPrice: 180,
    currency: 'USD',
    status: 'confirmed'
  });

  const invalid = await api(`/api/reviews/${completedBooking._id}`, {
    method: 'POST',
    token: owner.payload.token,
    body: { rating: 6, comment: 'This rating is outside the valid range.' }
  });
  assert.equal(invalid.status, 400);

  const premature = await api(`/api/reviews/${upcomingBooking._id}`, {
    method: 'POST',
    token: owner.payload.token,
    body: { rating: 5, comment: 'The trip has not happened yet.' }
  });
  assert.equal(premature.status, 409);

  const wrongOwner = await api(`/api/reviews/${completedBooking._id}`, {
    method: 'POST',
    token: other.payload.token,
    body: { rating: 5, comment: 'I did not take this trip myself.' }
  });
  assert.equal(wrongOwner.status, 404);

  const created = await api(`/api/reviews/${completedBooking._id}`, {
    method: 'POST',
    token: owner.payload.token,
    body: { rating: 5, comment: 'Wonderful tour and excellent guide.' }
  });
  assert.equal(created.status, 201);
  reviewId = created.payload.data.id;

  const duplicate = await api(`/api/reviews/${completedBooking._id}`, {
    method: 'POST',
    token: owner.payload.token,
    body: { rating: 4, comment: 'A second review is not allowed.' }
  });
  assert.equal(duplicate.status, 409);

  const publicReviews = await api(`/api/reviews/${tourPackage._id}`);
  assert.equal(publicReviews.status, 200);
  assert.equal(publicReviews.payload.summary.count, 1);
  assert.equal(publicReviews.payload.summary.averageRating, 5);
  assert.equal(publicReviews.payload.data[0].author, 'Review Owner');
  assert.equal('user' in publicReviews.payload.data[0], false);

  const otherEdit = await api(`/api/reviews/review/${reviewId}`, {
    method: 'PATCH',
    token: other.payload.token,
    body: { rating: 1 }
  });
  assert.equal(otherEdit.status, 404);

  const updated = await api(`/api/reviews/review/${reviewId}`, {
    method: 'PATCH',
    token: owner.payload.token,
    body: { rating: 4 }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.payload.data.rating, 4);

  const mine = await api('/api/reviews/mine', { token: owner.payload.token });
  assert.equal(mine.payload.data.length, 1);
  assert.equal(mine.payload.data[0].bookingId, String(completedBooking._id));

  const deleted = await api(`/api/reviews/review/${reviewId}`, {
    method: 'DELETE',
    token: owner.payload.token
  });
  assert.equal(deleted.status, 200);
  reviewId = null;
  assert.equal((await api(`/api/reviews/${tourPackage._id}`)).payload.summary.count, 0);
});
