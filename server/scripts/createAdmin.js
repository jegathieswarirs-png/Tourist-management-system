import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Admin from '../models/Admin.js';

async function syncAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first.');
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must contain at least 12 characters.');
  }

  await connectDB();
  const passwordHash = await bcrypt.hash(password, 12);
  const existingAdmin = await Admin.findOne({ email });
  if (existingAdmin) {
    existingAdmin.passwordHash = passwordHash;
    await existingAdmin.save();
    console.log(`Updated admin account for ${email}.`);
    return;
  }

  const admins = await Admin.find().select('_id').limit(2);
  if (admins.length > 1) {
    throw new Error(
      'Multiple admin accounts exist. Update the intended account directly before syncing a different email.'
    );
  }
  if (admins.length === 1) {
    await Admin.findByIdAndUpdate(
      admins[0]._id,
      { $set: { email, passwordHash } },
      { runValidators: true }
    );
    console.log(`Updated the existing admin account to ${email}.`);
    return;
  }

  await Admin.create({ email, passwordHash });
  console.log(`Created admin account for ${email}.`);
}

try {
  await syncAdmin();
} catch (error) {
  console.error(`Admin setup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
