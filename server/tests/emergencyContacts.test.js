import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import EmergencyContact from '../models/EmergencyContact.js';
import User from '../models/User.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let ownerId;
let otherUserId;
let contactId;

before(async () => {
  await connectDB();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  const userIds = [ownerId, otherUserId].filter(Boolean);
  if (userIds.length) {
    await EmergencyContact.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
  }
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

test('users can manage private emergency contacts with validated details', async () => {
  assert.equal((await api('/api/emergency-contacts')).status, 401);

  const owner = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Emergency Contact Owner',
      email: `emergency-owner-${Date.now()}@example.com`,
      password: 'emergency-owner-password'
    }
  });
  assert.equal(owner.status, 201);
  ownerId = owner.payload.user.id;

  const other = await api('/api/users/register', {
    method: 'POST',
    body: {
      name: 'Other Emergency User',
      email: `emergency-other-${Date.now()}@example.com`,
      password: 'emergency-other-password'
    }
  });
  assert.equal(other.status, 201);
  otherUserId = other.payload.user.id;

  const invalid = await api('/api/emergency-contacts', {
    method: 'POST',
    token: owner.payload.token,
    body: {
      name: 'Trusted Contact',
      relationship: 'Sibling',
      phone: 'not-a-phone-number',
      email: 'not-an-email'
    }
  });
  assert.equal(invalid.status, 400);

  const created = await api('/api/emergency-contacts', {
    method: 'POST',
    token: owner.payload.token,
    body: {
      name: 'Trusted Contact',
      relationship: 'Sibling',
      phone: '+1 (415) 555-0132',
      email: 'CONTACT@example.com',
      notes: 'Call if I cannot be reached.'
    }
  });
  assert.equal(created.status, 201);
  contactId = created.payload.data._id;
  assert.equal(created.payload.data.email, 'contact@example.com');

  const ownerList = await api('/api/emergency-contacts', { token: owner.payload.token });
  assert.equal(ownerList.payload.data.length, 1);
  assert.equal(ownerList.payload.data[0]._id, contactId);

  const otherList = await api('/api/emergency-contacts', { token: other.payload.token });
  assert.equal(otherList.payload.data.length, 0);

  const otherEdit = await api(`/api/emergency-contacts/${contactId}`, {
    method: 'PATCH',
    token: other.payload.token,
    body: { name: 'Unauthorized edit' }
  });
  assert.equal(otherEdit.status, 404);

  const updated = await api(`/api/emergency-contacts/${contactId}`, {
    method: 'PATCH',
    token: owner.payload.token,
    body: { phone: '+44 20 7946 0958', notes: 'Updated contact details.' }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.payload.data.phone, '+44 20 7946 0958');
  assert.equal(updated.payload.data.name, 'Trusted Contact');

  const otherDelete = await api(`/api/emergency-contacts/${contactId}`, {
    method: 'DELETE',
    token: other.payload.token
  });
  assert.equal(otherDelete.status, 404);

  const deleted = await api(`/api/emergency-contacts/${contactId}`, {
    method: 'DELETE',
    token: owner.payload.token
  });
  assert.equal(deleted.status, 200);
  contactId = null;
  assert.equal((await api('/api/emergency-contacts', { token: owner.payload.token })).payload.data.length, 0);
});
