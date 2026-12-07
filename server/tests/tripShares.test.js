import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import Booking from '../models/Booking.js';
import TouristPlace from '../models/TouristPlace.js';
import TourPackage from '../models/TourPackage.js';
import TripShare from '../models/TripShare.js';
import User from '../models/User.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let destination;
let tourPackage;
let booking;
let ownerId;
let otherUserId;
let shareId;

before(async () => {
  await connectDB();
  destination = await TouristPlace.create({
    name: 'Shared Trip Destination',
    city: 'Share City',
    country: 'Share Country',
    description: 'Destination used by the trip share test.'
  });
  tourPackage = await TourPackage.create({
    title: 'Shared Trip Package',
    description: 'Package used by the trip share test.',
    destinations: [destination._id],
    durationDays: 5,
    price: 250,
    currency: 'USD'
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  const userIds = [ownerId, otherUserId].filter(Boolean);
  if (userIds.length) {
    await TripShare.deleteMany({ user: { $in: userIds } });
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

test('users can create, view, and revoke private trip share links', async () => {
  assert.equal((await api('/api/trip-shares')).status, 401);

  const ownerRegistration = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Trip Owner',
      email: `trip-owner-${Date.now()}@example.com`,
      password: 'trip-owner-test-password'
    }
  });
  assert.equal(ownerRegistration.status, 201);
  ownerId = ownerRegistration.payload.user.id;

  const otherRegistration = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Other Traveler',
      email: `trip-other-${Date.now()}@example.com`,
      password: 'other-traveler-test-password'
    }
  });
  assert.equal(otherRegistration.status, 201);
  otherUserId = otherRegistration.payload.user.id;

  booking = await Booking.create({
    user: ownerId,
    tourPackage: tourPackage._id,
    packageTitle: tourPackage.title,
    startDate: new Date('2030-07-12T00:00:00.000Z'),
    travelers: 2,
    pricePerTraveler: 250,
    totalPrice: 500,
    currency: 'USD',
    specialRequests: 'Private request that must not be shared.'
  });

  const wrongOwner = await api(`/api/trip-shares/${booking._id}`, {
    method: 'POST',
    token: otherRegistration.payload.token
  });
  assert.equal(wrongOwner.status, 404);

  const created = await api(`/api/trip-shares/${booking._id}`, {
    method: 'POST',
    token: ownerRegistration.payload.token
  });
  assert.equal(created.status, 201);
  assert.match(created.payload.data.shareUrl, /^\/shared-trips\/[A-Za-z0-9_-]{43}$/);
  shareId = created.payload.data.id;
  assert.equal(created.payload.message.includes('not be shown again'), true);

  const duplicate = await api(`/api/trip-shares/${booking._id}`, {
    method: 'POST',
    token: ownerRegistration.payload.token
  });
  assert.equal(duplicate.status, 409);

  const token = created.payload.data.shareUrl.split('/').pop();
  const sharedTrip = await api(`/api/trip-shares/shared/${token}`);
  assert.equal(sharedTrip.status, 200);
  assert.deepEqual(sharedTrip.payload.data.destinations, [
    { name: destination.name, city: destination.city, country: destination.country }
  ]);
  assert.equal(sharedTrip.payload.data.packageTitle, booking.packageTitle);
  assert.equal(sharedTrip.payload.data.travelers, 2);
  assert.equal('specialRequests' in sharedTrip.payload.data, false);
  assert.equal('totalPrice' in sharedTrip.payload.data, false);
  assert.equal('user' in sharedTrip.payload.data, false);

  const activeShares = await api('/api/trip-shares', { token: ownerRegistration.payload.token });
  assert.equal(activeShares.payload.data.length, 1);
  assert.equal(activeShares.payload.data[0].id, shareId);

  const otherUserRevoke = await api(`/api/trip-shares/${shareId}`, {
    method: 'DELETE',
    token: otherRegistration.payload.token
  });
  assert.equal(otherUserRevoke.status, 404);

  const revoked = await api(`/api/trip-shares/${shareId}`, {
    method: 'DELETE',
    token: ownerRegistration.payload.token
  });
  assert.equal(revoked.status, 200);
  assert.equal((await api(`/api/trip-shares/shared/${token}`)).status, 404);
  assert.equal((await api('/api/trip-shares', { token: ownerRegistration.payload.token })).payload.data.length, 0);
});
