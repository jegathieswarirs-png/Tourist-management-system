import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

export async function getAdminLoginConfig(_request, response) {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  const configuredAdmin = configuredEmail
    ? await Admin.findOne({ email: configuredEmail }).select('email').lean()
    : null;
  const admin = configuredAdmin || await Admin.findOne()
    .sort({ createdAt: 1 })
    .select('email')
    .lean();

  return response.json({
    adminEmail: admin?.email || configuredEmail
  });
}

export async function login(request, response) {
  const email =
    typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  const password =
    typeof request.body?.password === 'string' ? request.body.password : '';

  if (!email || !password) {
    return response.status(400).json({ message: 'Email and password are required.' });
  }

  if (!process.env.JWT_SECRET) {
    return response.status(500).json({ message: 'Authentication is not configured.' });
  }

  const admin = await Admin.findOne({ email }).select('+passwordHash');
  if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
    return response.status(401).json({ message: 'Email or password is incorrect.' });
  }

  const token = jwt.sign(
    { sub: String(admin._id), email: admin.email, role: 'admin' },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );

  return response.json({
    token,
    admin: { id: String(admin._id), email: admin.email }
  });
}
