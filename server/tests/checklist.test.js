import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import ChecklistItem from '../models/ChecklistItem.js';
import User from '../models/User.js';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-outside-tests';

let server;
let baseUrl;
let firstUser;
let secondUser;
let itemId;

before(async () => {
  await connectDB();
  firstUser = await User.create({
    name: 'Checklist Owner',
    email: `checklist-owner-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-user-password-123', 4)
  });
  secondUser = await User.create({
    name: 'Other Checklist User',
    email: `checklist-other-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('test-user-password-456', 4)
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (firstUser || secondUser) {
    await ChecklistItem.deleteMany({
      user: { $in: [firstUser?._id, secondUser?._id].filter(Boolean) }
    });
  }
  if (firstUser) await User.findByIdAndDelete(firstUser._id);
  if (secondUser) await User.findByIdAndDelete(secondUser._id);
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

async function getToken(user, password) {
  const result = await api('/api/users/login', {
    method: 'POST',
    body: { email: user.email, password }
  });
  assert.equal(result.status, 200);
  return result.payload.token;
}

test('checklist items support private create, edit, complete, and delete operations', async () => {
  assert.equal((await api('/api/checklist')).status, 401);
  const firstToken = await getToken(firstUser, 'test-user-password-123');
  const secondToken = await getToken(secondUser, 'test-user-password-456');

  const invalid = await api('/api/checklist', {
    method: 'POST',
    token: firstToken,
    body: { title: '   ', category: 'packing' }
  });
  assert.equal(invalid.status, 400);

  const created = await api('/api/checklist', {
    method: 'POST',
    token: firstToken,
    body: {
      title: 'Pack travel documents',
      category: 'documents',
      notes: 'Keep passport in the carry-on.'
    }
  });
  assert.equal(created.status, 201);
  itemId = created.payload.data._id;
  assert.equal(created.payload.data.completed, false);

  const updated = await api(`/api/checklist/${itemId}`, {
    method: 'PATCH',
    token: firstToken,
    body: { completed: true, title: 'Check travel documents' }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.payload.data.completed, true);
  assert.equal(updated.payload.data.title, 'Check travel documents');

  const otherUserUpdate = await api(`/api/checklist/${itemId}`, {
    method: 'PATCH',
    token: secondToken,
    body: { completed: false }
  });
  assert.equal(otherUserUpdate.status, 404);

  const otherUserDelete = await api(`/api/checklist/${itemId}`, {
    method: 'DELETE',
    token: secondToken
  });
  assert.equal(otherUserDelete.status, 404);

  const list = await api('/api/checklist', { token: firstToken });
  assert.equal(list.payload.data.length, 1);
  assert.equal(list.payload.data[0]._id, itemId);

  const deleted = await api(`/api/checklist/${itemId}`, {
    method: 'DELETE',
    token: firstToken
  });
  assert.equal(deleted.status, 200);
  itemId = null;
  assert.equal((await api('/api/checklist', { token: firstToken })).payload.data.length, 0);
});
