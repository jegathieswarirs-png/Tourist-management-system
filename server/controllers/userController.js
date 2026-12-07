import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function createUserToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('Authentication is not configured.');
  }

  return jwt.sign(
    { sub: String(user._id), email: user.email, role: 'user' },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}

export async function registerUser(request, response) {
  const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
  const email =
    typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  const password = typeof request.body?.password === 'string' ? request.body.password : '';

  if (!name || name.length > 100) {
    return response.status(400).json({ message: 'Name is required and must be 100 characters or fewer.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ message: 'Enter a valid email address.' });
  }
  if (password.length < 12 || password.length > 128) {
    return response.status(400).json({ message: 'Password must be between 12 and 128 characters.' });
  }
  if (!process.env.JWT_SECRET) {
    return response.status(500).json({ message: 'Authentication is not configured.' });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return response.status(409).json({ message: 'An account already exists for this email.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  const token = createUserToken(user);

  return response.status(201).json({
    token,
    user: { id: String(user._id), name: user.name, email: user.email }
  });
}

export async function loginUser(request, response) {
  const email =
    typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  const password = typeof request.body?.password === 'string' ? request.body.password : '';

  if (!email || !password) {
    return response.status(400).json({ message: 'Email and password are required.' });
  }
  if (!process.env.JWT_SECRET) {
    return response.status(500).json({ message: 'Authentication is not configured.' });
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return response.status(401).json({ message: 'Email or password is incorrect.' });
  }

  const token = createUserToken(user);
  return response.json({
    token,
    user: { id: String(user._id), name: user.name, email: user.email }
  });
}
