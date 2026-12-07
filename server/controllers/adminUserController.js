import Booking from '../models/Booking.js';
import User from '../models/User.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listAdminUsers(request, response) {
  const search = typeof request.query.q === 'string' ? request.query.q.trim() : '';
  const page = request.query.page === undefined ? 1 : Number(request.query.page);
  const limit = request.query.limit === undefined ? 25 : Number(request.query.limit);

  if (search.length > 100) {
    return response.status(400).json({ message: 'Search must be 100 characters or fewer.' });
  }
  if (!Number.isInteger(page) || page < 1) {
    return response.status(400).json({ message: 'Page must be a positive whole number.' });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return response.status(400).json({ message: 'Page size must be from 1 to 50.' });
  }

  const filter = search
    ? { $or: [
      { name: { $regex: escapeRegex(search), $options: 'i' } },
      { email: { $regex: escapeRegex(search), $options: 'i' } }
    ] }
    : {};

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter)
  ]);
  const bookingCounts = users.length
    ? await Booking.aggregate([
      { $match: { user: { $in: users.map((user) => user._id) } } },
      { $group: { _id: '$user', count: { $sum: 1 } } }
    ])
    : [];
  const countsByUser = new Map(bookingCounts.map(({ _id, count }) => [String(_id), count]));

  return response.json({
    data: users.map((user) => ({
      id: user._id,
      name: user.name,
      email: user.email,
      joinedAt: user.createdAt,
      bookingCount: countsByUser.get(String(user._id)) || 0
    })),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
}
