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
import User from '../models/User.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let admin;
let user;

before(async () => {
  await connectDB();
  admin = await Admin.create({
    email: `admin-reports-test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-admin-password-123', 4)
  });
  user = await User.create({
    name: 'Report Test Traveler',
    email: `report-traveler-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-user-password-123', 4)
  });

  const sharedFields = {
    user: user._id,
    startDate: new Date('2030-07-12T00:00:00.000Z'),
    travelers: 1
  };
  await Booking.create([
    {
      ...sharedFields,
      packageTitle: 'Coastal Explorer',
      status: 'confirmed',
      pricePerTraveler: 200,
      totalPrice: 200,
      currency: 'USD',
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      updatedAt: new Date('2026-03-10T00:00:00.000Z')
    },
    {
      ...sharedFields,
      packageTitle: 'Coastal Explorer',
      status: 'pending',
      pricePerTraveler: 200,
      totalPrice: 200,
      currency: 'USD',
      createdAt: new Date('2026-03-11T23:59:59.000Z'),
      updatedAt: new Date('2026-03-11T23:59:59.000Z')
    },
    {
      ...sharedFields,
      packageTitle: 'Mountain Discovery',
      status: 'confirmed',
      pricePerTraveler: 360,
      totalPrice: 360,
      currency: 'EUR',
      createdAt: new Date('2026-03-11T12:00:00.000Z'),
      updatedAt: new Date('2026-03-11T12:00:00.000Z')
    },
    {
      ...sharedFields,
      packageTitle: 'Outside Date Range',
      status: 'rejected',
      pricePerTraveler: 500,
      totalPrice: 500,
      currency: 'USD',
      createdAt: new Date('2026-03-12T00:00:00.000Z'),
      updatedAt: new Date('2026-03-12T00:00:00.000Z')
    }
  ]);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (user) {
    await Booking.deleteMany({ user: user._id });
    await User.findByIdAndDelete(user._id);
  }
  if (admin) await Admin.findByIdAndDelete(admin._id);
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

test('admin report filters by request date and groups statuses and revenue by currency', async () => {
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: admin.email, password: 'test-admin-password-123' }
  });
  const userLogin = await api('/api/users/login', {
    method: 'POST',
    body: { email: user.email, password: 'test-user-password-123' }
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(userLogin.status, 200);

  assert.equal((await api('/api/admin/reports')).status, 401);
  assert.equal(
    (await api('/api/admin/reports', { token: userLogin.payload.token })).status,
    403
  );

  const report = await api('/api/admin/reports?from=2026-03-10&to=2026-03-11', {
    token: adminLogin.payload.token
  });
  assert.equal(report.status, 200);
  assert.equal(report.payload.data.summary.totalBookings, 3);
  assert.equal(report.payload.data.summary.bookingsByStatus.confirmed, 2);
  assert.equal(report.payload.data.summary.bookingsByStatus.pending, 1);
  assert.deepEqual(report.payload.data.summary.confirmedRevenueByCurrency, [
    { currency: 'EUR', total: 360, bookings: 1 },
    { currency: 'USD', total: 200, bookings: 1 }
  ]);
  assert.equal(report.payload.data.topPackages[0].title, 'Coastal Explorer');
  assert.equal(report.payload.data.topPackages[0].bookingCount, 2);
  assert.equal(report.payload.data.filters.from, '2026-03-10');
  assert.equal(report.payload.data.filters.to, '2026-03-11');

  assert.equal((await api('/api/admin/reports?from=2026-02-30', {
    token: adminLogin.payload.token
  })).status, 400);
  assert.equal((await api('/api/admin/reports?from=2026-03-12&to=2026-03-10', {
    token: adminLogin.payload.token
  })).status, 400);
});
