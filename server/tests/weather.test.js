import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import TouristPlace from '../models/TouristPlace.js';

let server;
let baseUrl;
let destination;

before(async () => {
  await connectDB();
  destination = await TouristPlace.create({
    name: 'Weather Test Destination',
    city: 'Test City',
    country: 'Test Country',
    description: 'Destination without coordinates.'
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (destination) await TouristPlace.findByIdAndDelete(destination._id);
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await mongoose.disconnect();
});

test('weather endpoint validates destinations and requires saved coordinates', async () => {
  const invalidId = await fetch(`${baseUrl}/api/weather/not-an-id`);
  assert.equal(invalidId.status, 400);

  const missingCoordinates = await fetch(`${baseUrl}/api/weather/${destination._id}`);
  assert.equal(missingCoordinates.status, 422);
  const payload = await missingCoordinates.json();
  assert.match(payload.message, /latitude and longitude/i);
});
