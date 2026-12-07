import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import Admin from '../models/Admin.js';
import Booking from '../models/Booking.js';
import TouristPlace from '../models/TouristPlace.js';
import TourPackage from '../models/TourPackage.js';
import User from '../models/User.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let admin;
let user;
let destination;
let tourPackage;

before(async () => {
  await connectDB();
  admin = await Admin.create({
    email: `admin-booking-test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-admin-password-123', 4)
  });
  user = await User.create({
    name: 'Booking Queue Test User',
    email: `booking-queue-test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-user-password-123', 4)
  });
  destination = await TouristPlace.create({
    name: 'Admin Queue Test Destination',
    city: 'Test City',
    country: 'Test Country',
    description: 'Destination used by the admin booking test.'
  });
  tourPackage = await TourPackage.create({
    title: 'Admin Queue Test Package',
    description: 'Package used by the admin booking test.',
    destinations: [destination._id],
    durationDays: 2,
    price: 180,
    currency: 'USD',
    maxGroupSize: 4
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (user) await Booking.deleteMany({ user: user._id });
  if (user) await User.findByIdAndDelete(user._id);
  if (admin) await Admin.findByIdAndDelete(admin._id);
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

test('admins can review booking details and resolve pending requests', async () => {
  const userLogin = await api('/api/users/login', {
    method: 'POST',
    body: { email: user.email, password: 'test-user-password-123' }
  });
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: admin.email, password: 'test-admin-password-123' }
  });
  assert.equal(userLogin.status, 200);
  assert.equal(adminLogin.status, 200);

  const loginConfig = await api('/api/auth/config');
  assert.equal(loginConfig.status, 200);
  assert.equal(typeof loginConfig.payload.adminEmail, 'string');
  assert.ok(loginConfig.payload.adminEmail.length > 0);
  assert.equal('adminPassword' in loginConfig.payload, false);

  const userToken = userLogin.payload.token;
  const adminToken = adminLogin.payload.token;
  assert.equal((await api('/api/admin/bookings', { token: userToken })).status, 403);
  assert.equal((await api('/api/admin/bookings')).status, 401);

  const firstBooking = await api('/api/bookings', {
    method: 'POST',
    token: userToken,
    body: {
      tourPackageId: String(tourPackage._id),
      startDate: futureDate(12),
      travelers: 2
    }
  });
  assert.equal(firstBooking.status, 201);

  const queue = await api('/api/admin/bookings', { token: adminToken });
  assert.equal(queue.status, 200);
  const queuedBooking = queue.payload.data.find(
    (booking) => booking._id === firstBooking.payload.data._id
  );
  assert.ok(queuedBooking);
  assert.equal(queuedBooking.user.name, user.name);
  assert.equal(queuedBooking.user.email, user.email);
  assert.equal(queuedBooking.tourPackage.title, tourPackage.title);

  const invalidStatus = await api(
    `/api/admin/bookings/${firstBooking.payload.data._id}/status`,
    { method: 'PATCH', token: adminToken, body: { status: 'cancelled' } }
  );
  assert.equal(invalidStatus.status, 400);

  const confirmed = await api(
    `/api/admin/bookings/${firstBooking.payload.data._id}/status`,
    { method: 'PATCH', token: adminToken, body: { status: 'confirmed' } }
  );
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.payload.data.status, 'confirmed');

  const repeatedDecision = await api(
    `/api/admin/bookings/${firstBooking.payload.data._id}/status`,
    { method: 'PATCH', token: adminToken, body: { status: 'rejected' } }
  );
  assert.equal(repeatedDecision.status, 409);

  const userCancel = await api(
    `/api/bookings/${firstBooking.payload.data._id}/cancel`,
    { method: 'PATCH', token: userToken }
  );
  assert.equal(userCancel.status, 409);

  const secondBooking = await api('/api/bookings', {
    method: 'POST',
    token: userToken,
    body: {
      tourPackageId: String(tourPackage._id),
      startDate: futureDate(18),
      travelers: 1
    }
  });
  assert.equal(secondBooking.status, 201);

  const rejected = await api(
    `/api/admin/bookings/${secondBooking.payload.data._id}/status`,
    { method: 'PATCH', token: adminToken, body: { status: 'rejected' } }
  );
  assert.equal(rejected.status, 200);
  assert.equal(rejected.payload.data.status, 'rejected');
});
