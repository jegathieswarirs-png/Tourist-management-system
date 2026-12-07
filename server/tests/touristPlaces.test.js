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

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let admin;
let placeId;

before(async () => {
  await connectDB();
  admin = await Admin.create({
    email: `test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-password-1234', 4)
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (placeId) await TouristPlace.findByIdAndDelete(placeId);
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

test('admin can sign in and complete validated tourist-place CRUD', async () => {
  const denied = await api('/api/places', {
    method: 'POST',
    body: { name: 'Unauthorized place' }
  });
  assert.equal(denied.status, 401);

  const badLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: admin.email, password: 'wrong-password' }
  });
  assert.equal(badLogin.status, 401);

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { email: admin.email, password: 'test-password-1234' }
  });
  assert.equal(login.status, 200);
  const token = login.payload.token;
  assert.ok(token);

  const invalidPlace = await api('/api/places', {
    method: 'POST',
    token,
    body: { name: '   ', city: 'Rome', country: 'Italy', description: 'A place' }
  });
  assert.equal(invalidPlace.status, 400);

  const incompleteCoordinates = await api('/api/places', {
    method: 'POST',
    token,
    body: {
      name: 'Incomplete Coordinate Place',
      city: 'Rome',
      country: 'Italy',
      description: 'Coordinates must be supplied together.',
      latitude: 41.9
    }
  });
  assert.equal(incompleteCoordinates.status, 400);

  const outOfRangeCoordinates = await api('/api/places', {
    method: 'POST',
    token,
    body: {
      name: 'Out of Range Place',
      city: 'Rome',
      country: 'Italy',
      description: 'Coordinates must be within valid ranges.',
      latitude: 91,
      longitude: 12.5
    }
  });
  assert.equal(outOfRangeCoordinates.status, 400);

  const created = await api('/api/places', {
    method: 'POST',
    token,
    body: {
      name: 'Test Colosseum',
      city: 'Rome',
      country: 'Italy',
      description: 'A test destination.',
      bestTimeToVisit: 'Spring'
    }
  });
  assert.equal(created.status, 201);
  placeId = created.payload.data._id;

  const listed = await api('/api/places');
  assert.equal(listed.status, 200);
  assert.ok(listed.payload.data.some((place) => place._id === placeId));

  const fetched = await api(`/api/places/${placeId}`);
  assert.equal(fetched.payload.data.name, 'Test Colosseum');

  const updated = await api(`/api/places/${placeId}`, {
    method: 'PATCH',
    token,
    body: { description: 'Updated test destination.' }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.payload.data.description, 'Updated test destination.');

  const emptyUpdate = await api(`/api/places/${placeId}`, {
    method: 'PATCH',
    token,
    body: {}
  });
  assert.equal(emptyUpdate.status, 400);

  const deleted = await api(`/api/places/${placeId}`, { method: 'DELETE', token });
  assert.equal(deleted.status, 200);
  placeId = null;
  assert.equal((await api(`/api/places/${created.payload.data._id}`)).status, 404);
});
