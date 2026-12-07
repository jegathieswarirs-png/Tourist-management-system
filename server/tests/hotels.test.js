import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import Admin from '../models/Admin.js';
import Hotel from '../models/Hotel.js';
import TouristPlace from '../models/TouristPlace.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let admin;
let destination;
let hotelId;

before(async () => {
  await connectDB();
  admin = await Admin.create({
    email: `hotel-test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-admin-password-123', 4)
  });
  destination = await TouristPlace.create({
    name: 'Hotel Test Destination',
    city: 'Test City',
    country: 'Test Country',
    description: 'Destination used by the hotel API test.'
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (hotelId) await Hotel.findByIdAndDelete(hotelId);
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

test('admin can manage validated hotels linked to tourist places', async () => {
  const denied = await api('/api/hotels', {
    method: 'POST',
    body: { name: 'Unauthorized hotel' }
  });
  assert.equal(denied.status, 401);

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { email: admin.email, password: 'test-admin-password-123' }
  });
  assert.equal(login.status, 200);
  const token = login.payload.token;

  const invalid = await api('/api/hotels', {
    method: 'POST',
    token,
    body: {
      name: 'Invalid hotel',
      destination: String(destination._id),
      address: '1 Test Street',
      starRating: 6,
      pricePerNight: 120
    }
  });
  assert.equal(invalid.status, 400);

  const missingPlace = await api('/api/hotels', {
    method: 'POST',
    token,
    body: {
      name: 'Missing destination hotel',
      destination: String(new mongoose.Types.ObjectId()),
      address: '1 Test Street',
      starRating: 4,
      pricePerNight: 120
    }
  });
  assert.equal(missingPlace.status, 400);

  const created = await api('/api/hotels', {
    method: 'POST',
    token,
    body: {
      name: 'Test Harbour Hotel',
      destination: String(destination._id),
      address: '1 Example Street, Test City',
      starRating: 4,
      pricePerNight: 120.5,
      currency: 'eur',
      amenities: ['Wi-Fi', 'Breakfast'],
      contactPhone: '+1-555-0100'
    }
  });
  assert.equal(created.status, 201);
  hotelId = created.payload.data._id;
  assert.equal(created.payload.data.currency, 'EUR');
  assert.equal(created.payload.data.destination.name, destination.name);

  const list = await api('/api/hotels');
  assert.ok(list.payload.data.some((hotel) => hotel._id === hotelId));

  const detail = await api(`/api/hotels/${hotelId}`);
  assert.equal(detail.payload.data.name, 'Test Harbour Hotel');

  const emptyUpdate = await api(`/api/hotels/${hotelId}`, {
    method: 'PATCH',
    token,
    body: {}
  });
  assert.equal(emptyUpdate.status, 400);

  const update = await api(`/api/hotels/${hotelId}`, {
    method: 'PATCH',
    token,
    body: { pricePerNight: 145, amenities: ['Wi-Fi'] }
  });
  assert.equal(update.status, 200);
  assert.equal(update.payload.data.pricePerNight, 145);
  assert.deepEqual(update.payload.data.amenities, ['Wi-Fi']);

  const protectedPlace = await api(`/api/places/${destination._id}`, {
    method: 'DELETE',
    token
  });
  assert.equal(protectedPlace.status, 409);

  const deleted = await api(`/api/hotels/${hotelId}`, { method: 'DELETE', token });
  assert.equal(deleted.status, 200);
  hotelId = null;
  assert.equal((await api(`/api/hotels/${created.payload.data._id}`)).status, 404);

  const deletePlace = await api(`/api/places/${destination._id}`, {
    method: 'DELETE',
    token
  });
  assert.equal(deletePlace.status, 200);
  destination = null;
});
