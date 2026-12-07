import Booking from '../models/Booking.js';
import User from '../models/User.js';

function parseDate(value, field, response) {
  if (value === undefined) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    response.status(400).json({ message: `${field} must use YYYY-MM-DD format.` });
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    response.status(400).json({ message: `${field} is not a valid calendar date.` });
    return false;
  }
  return date;
}

export async function getAdminReport(request, response) {
  const from = parseDate(request.query.from, 'Start date', response);
  if (from === false) return;
  const to = parseDate(request.query.to, 'End date', response);
  if (to === false) return;
  if (from && to && from > to) {
    return response.status(400).json({ message: 'Start date must be on or before end date.' });
  }

  const createdAt = {};
  if (from) createdAt.$gte = from;
  if (to) {
    const endExclusive = new Date(to);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
    createdAt.$lt = endExclusive;
  }
  const bookingMatch = Object.keys(createdAt).length ? { createdAt } : {};

  const [statusCounts, revenueByCurrency, packageRows, userCount] = await Promise.all([
    Booking.aggregate([
      { $match: bookingMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Booking.aggregate([
      { $match: { ...bookingMatch, status: 'confirmed' } },
      { $group: { _id: '$currency', total: { $sum: '$totalPrice' }, bookings: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    Booking.aggregate([
      { $match: bookingMatch },
      {
        $group: {
          _id: '$packageTitle',
          bookingCount: { $sum: 1 },
          confirmedBookingCount: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] }
          }
        }
      },
      { $sort: { bookingCount: -1, _id: 1 } },
      { $limit: 10 }
    ]),
    User.countDocuments()
  ]);

  const bookingsByStatus = {
    pending: 0,
    confirmed: 0,
    rejected: 0,
    cancelled: 0
  };
  for (const { _id, count } of statusCounts) {
    if (Object.hasOwn(bookingsByStatus, _id)) bookingsByStatus[_id] = count;
  }

  return response.json({
    data: {
      filters: {
        from: from ? from.toISOString().slice(0, 10) : '',
        to: to ? to.toISOString().slice(0, 10) : ''
      },
      summary: {
        totalBookings: Object.values(bookingsByStatus).reduce((total, count) => total + count, 0),
        totalUsers: userCount,
        bookingsByStatus,
        confirmedRevenueByCurrency: revenueByCurrency.map(({ _id, total, bookings }) => ({
          currency: _id,
          total,
          bookings
        }))
      },
      topPackages: packageRows.map(({ _id, bookingCount, confirmedBookingCount }) => ({
        title: _id,
        bookingCount,
        confirmedBookingCount
      }))
    }
  });
}
