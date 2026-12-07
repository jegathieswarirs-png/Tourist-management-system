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
import EmergencyContact from '../models/EmergencyContact.js';
import User from '../models/User.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let admin;
let user;
let secondUser;

before(async () => {
  await connectDB();
  admin = await Admin.create({
    email: `admin-users-test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-admin-password-123', 4)
  });
  user = await User.create({
    name: 'Admin Directory Searchable',
    email: `admin-directory-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-user-password-123', 4)
  });
  secondUser = await User.create({
    name: 'Other Directory User',
    email: `other-directory-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('other-user-password-123', 4)
  });
  await Booking.create({
    user: user._id,
    packageTitle: 'Admin User Test Booking',
    startDate: new Date('2030-07-12T00:00:00.000Z'),
    travelers: 1,
    pricePerTraveler: 100,
    totalPrice: 100,
    currency: 'USD'
  });
  await EmergencyContact.create({
    user: user._id,
    name: 'Private Emergency Contact',
    relationship: 'Friend',
    phone: '+1 555 555 1212'
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (user || secondUser) {
    const userIds = [user?._id, secondUser?._id].filter(Boolean);
    await Booking.deleteMany({ user: { $in: userIds } });
    await EmergencyContact.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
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

test('admin can search and page through safe user details, while other roles are denied', async () => {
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
  const adminToken = adminLogin.payload.token;

  assert.equal((await api('/api/admin/users')).status, 401);
  assert.equal((await api('/api/admin/users', { token: userLogin.payload.token })).status, 403);

  const results = await api('/api/admin/users?q=Searchable&page=1&limit=1', {
    token: adminToken
  });
  assert.equal(results.status, 200);
  assert.equal(results.payload.pagination.total, 1);
  assert.equal(results.payload.data.length, 1);
  assert.equal(results.payload.data[0].name, user.name);
  assert.equal(results.payload.data[0].email, user.email);
  assert.equal(results.payload.data[0].bookingCount, 1);
  assert.equal('passwordHash' in results.payload.data[0], false);
  assert.equal('emergencyContacts' in results.payload.data[0], false);
  assert.equal('phone' in results.payload.data[0], false);

  const invalidPage = await api('/api/admin/users?page=0', { token: adminToken });
  assert.equal(invalidPage.status, 400);
  const oversizedLimit = await api('/api/admin/users?limit=51', { token: adminToken });
  assert.equal(oversizedLimit.status, 400);
});
