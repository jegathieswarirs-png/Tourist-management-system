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
import User from '../models/User.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let destination;
let tourPackage;
const userIds = [];

before(async () => {
  await connectDB();
  destination = await TouristPlace.create({
    name: 'Booking Test Destination',
    city: 'Test City',
    country: 'Test Country',
    description: 'Destination used by the booking API test.'
  });
  tourPackage = await TourPackage.create({
    title: 'Booking Test Package',
    description: 'Package used by the booking API test.',
    destinations: [destination._id],
    durationDays: 4,
    price: 150,
    currency: 'EUR',
    maxGroupSize: 5
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (userIds.length) {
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

function futureDate(daysAhead) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}

test('users can register, request bookings, view history, and cancel pending requests', async () => {
  assert.equal((await api('/api/bookings')).status, 401);

  const invalidRegistration = await api('/api/users/register', {
    method: 'POST',
    body: { name: 'Test User', email: 'invalid@example.com', password: 'short' }
  });
  assert.equal(invalidRegistration.status, 400);

  const registration = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Booking Test User',
      email: `booking-test-${Date.now()}@example.com`,
      password: 'secure-test-password-123'
    }
  });
  assert.equal(registration.status, 201);
  const userId = registration.payload.user.id;
  userIds.push(userId);

  const wrongPasswordLogin = await api('/api/users/login', {
    method: 'POST',
    body: { email: registration.payload.user.email, password: 'wrong-password-123' }
  });
  assert.equal(wrongPasswordLogin.status, 401);

  const login = await api('/api/users/login', {
    method: 'POST',
    body: {
      email: registration.payload.user.email,
      password: 'secure-test-password-123'
    }
  });
  assert.equal(login.status, 200);
  const token = login.payload.token;

  const duplicate = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Booking Test User',
      email: registration.payload.user.email,
      password: 'secure-test-password-123'
    }
  });
  assert.equal(duplicate.status, 409);

  const invalidBooking = await api('/api/bookings', {
    method: 'POST',
    token,
    body: {
      tourPackageId: String(tourPackage._id),
      startDate: futureDate(10),
      travelers: 2,
      totalPrice: 1
    }
  });
  assert.equal(invalidBooking.status, 400);

  const pastDate = await api('/api/bookings', {
    method: 'POST',
    token,
    body: {
      tourPackageId: String(tourPackage._id),
      startDate: futureDate(-2),
      travelers: 2
    }
  });
  assert.equal(pastDate.status, 400);

  const tooManyTravelers = await api('/api/bookings', {
    method: 'POST',
    token,
    body: {
      tourPackageId: String(tourPackage._id),
      startDate: futureDate(10),
      travelers: 6
    }
  });
  assert.equal(tooManyTravelers.status, 400);

  const created = await api('/api/bookings', {
    method: 'POST',
    token,
    body: {
      tourPackageId: String(tourPackage._id),
      startDate: futureDate(10),
      travelers: 2,
      specialRequests: 'Vegetarian meal, if available.'
    }
  });
  assert.equal(created.status, 201);
  assert.equal(created.payload.data.status, 'pending');
  assert.equal(created.payload.data.pricePerTraveler, 150);
  assert.equal(created.payload.data.totalPrice, 300);
  assert.equal(created.payload.data.currency, 'EUR');

  const history = await api('/api/bookings', { token });
  assert.equal(history.payload.data.length, 1);
  assert.equal(history.payload.data[0].packageTitle, 'Booking Test Package');
  assert.equal(history.payload.data[0].tourPackage.title, 'Booking Test Package');

  const secondRegistration = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Another User',
      email: `booking-other-${Date.now()}@example.com`,
      password: 'another-secure-password-123'
    }
  });
  assert.equal(secondRegistration.status, 201);
  userIds.push(secondRegistration.payload.user.id);
  const otherHistory = await api('/api/bookings', {
    token: secondRegistration.payload.token
  });
  assert.equal(otherHistory.payload.data.length, 0);

  const otherUserCancel = await api(`/api/bookings/${created.payload.data._id}/cancel`, {
    method: 'PATCH',
    token: secondRegistration.payload.token
  });
  assert.equal(otherUserCancel.status, 404);

  const cancelled = await api(`/api/bookings/${created.payload.data._id}/cancel`, {
    method: 'PATCH',
    token
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.payload.data.status, 'cancelled');

  const repeatedCancel = await api(`/api/bookings/${created.payload.data._id}/cancel`, {
    method: 'PATCH',
    token
  });
  assert.equal(repeatedCancel.status, 409);
});
