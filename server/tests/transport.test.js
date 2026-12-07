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
import TransportOption from '../models/TransportOption.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let admin;
let destination;
let optionId;

before(async () => {
  await connectDB();
  admin = await Admin.create({
    email: `transport-test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-admin-password-123', 4)
  });
  destination = await TouristPlace.create({
    name: 'Transport Test Destination',
    city: 'Test City',
    country: 'Test Country',
    description: 'Destination used by the transport API test.'
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (optionId) await TransportOption.findByIdAndDelete(optionId);
  if (admin) await Admin.findByIdAndDelete(admin._id);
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

test('admins can manage transport options and travelers can filter by destination', async () => {
  const unauthorized = await api('/api/transport', {
    method: 'POST',
    body: { provider: 'Unauthorized provider' }
  });
  assert.equal(unauthorized.status, 401);

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { email: admin.email, password: 'test-admin-password-123' }
  });
  assert.equal(login.status, 200);
  const token = login.payload.token;

  const invalid = await api('/api/transport', {
    method: 'POST',
    token,
    body: {
      mode: 'rocket',
      provider: 'Invalid provider',
      origin: 'Test Airport',
      destination: String(destination._id)
    }
  });
  assert.equal(invalid.status, 400);

  const created = await api('/api/transport', {
    method: 'POST',
    token,
    body: {
      mode: 'train',
      provider: 'Regional Rail',
      origin: 'Central Station',
      destination: String(destination._id),
      estimatedDuration: '2 hours',
      estimatedPrice: 42.5,
      currency: 'cad',
      schedule: 'Daily departures at 08:00 and 14:00.',
      bookingUrl: 'https://rail.example.invalid/book'
    }
  });
  assert.equal(created.status, 201);
  optionId = created.payload.data._id;
  assert.equal(created.payload.data.currency, 'CAD');
  assert.equal(created.payload.data.destination.name, destination.name);

  const filtered = await api(`/api/transport?destinationId=${destination._id}`);
  assert.equal(filtered.status, 200);
  assert.equal(filtered.payload.data.length, 1);
  assert.equal(filtered.payload.data[0]._id, optionId);
  assert.equal((await api('/api/transport?destinationId=invalid')).status, 400);

  const fetched = await api(`/api/transport/${optionId}`);
  assert.equal(fetched.payload.data.provider, 'Regional Rail');

  const emptyUpdate = await api(`/api/transport/${optionId}`, {
    method: 'PATCH',
    token,
    body: {}
  });
  assert.equal(emptyUpdate.status, 400);

  const updated = await api(`/api/transport/${optionId}`, {
    method: 'PATCH',
    token,
    body: { provider: 'Updated Regional Rail', estimatedPrice: null }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.payload.data.provider, 'Updated Regional Rail');
  assert.equal(updated.payload.data.estimatedPrice, null);

  const deleted = await api(`/api/transport/${optionId}`, { method: 'DELETE', token });
  assert.equal(deleted.status, 200);
  optionId = null;
  assert.equal((await api(`/api/transport/${created.payload.data._id}`)).status, 404);
});
