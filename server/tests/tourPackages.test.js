import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import Admin from '../models/Admin.js';
import TouristPlace from '../models/TouristPlace.js';
import TourPackage from '../models/TourPackage.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let admin;
let destination;
let packageId;

before(async () => {
  await connectDB();
  admin = await Admin.create({
    email: `package-test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-password-1234', 4)
  });
  destination = await TouristPlace.create({
    name: 'Package Test Destination',
    city: 'Test City',
    country: 'Test Country',
    description: 'Destination used by the package API test.'
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (packageId) await TourPackage.findByIdAndDelete(packageId);
  if (destination) await TouristPlace.findByIdAndDelete(destination._id);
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

test('admin can manage validated tour packages linked to tourist places', async () => {
  const unauthorized = await api('/api/packages', {
    method: 'POST',
    body: { title: 'Unauthorized package' }
  });
  assert.equal(unauthorized.status, 401);

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { email: admin.email, password: 'test-password-1234' }
  });
  assert.equal(login.status, 200);
  const token = login.payload.token;

  const invalid = await api('/api/packages', {
    method: 'POST',
    token,
    body: {
      title: 'Invalid package',
      description: 'Invalid duration.',
      destinations: [String(destination._id)],
      durationDays: 0,
      price: 250
    }
  });
  assert.equal(invalid.status, 400);

  const missingPlace = await api('/api/packages', {
    method: 'POST',
    token,
    body: {
      title: 'Missing destination package',
      description: 'The referenced place does not exist.',
      destinations: [String(new mongoose.Types.ObjectId())],
      durationDays: 3,
      price: 250
    }
  });
  assert.equal(missingPlace.status, 400);

  const created = await api('/api/packages', {
    method: 'POST',
    token,
    body: {
      title: 'Test Weekend Escape',
      description: 'A test package linked to a tourist place.',
      destinations: [String(destination._id)],
      durationDays: 3,
      price: 250,
      currency: 'usd',
      maxGroupSize: 8
    }
  });
  assert.equal(created.status, 201);
  packageId = created.payload.data._id;
  assert.equal(created.payload.data.currency, 'USD');
  assert.equal(created.payload.data.destinations[0].name, destination.name);

  const protectedPlace = await api(`/api/places/${destination._id}`, {
    method: 'DELETE',
    token
  });
  assert.equal(protectedPlace.status, 409);

  const listed = await api('/api/packages');
  assert.ok(listed.payload.data.some((item) => item._id === packageId));

  const fetched = await api(`/api/packages/${packageId}`);
  assert.equal(fetched.payload.data.title, 'Test Weekend Escape');

  const updated = await api(`/api/packages/${packageId}`, {
    method: 'PATCH',
    token,
    body: { price: 275.5 }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.payload.data.price, 275.5);

  const emptyUpdate = await api(`/api/packages/${packageId}`, {
    method: 'PATCH',
    token,
    body: {}
  });
  assert.equal(emptyUpdate.status, 400);

  const deleted = await api(`/api/packages/${packageId}`, { method: 'DELETE', token });
  assert.equal(deleted.status, 200);
  packageId = null;
  assert.equal((await api(`/api/packages/${created.payload.data._id}`)).status, 404);
});
