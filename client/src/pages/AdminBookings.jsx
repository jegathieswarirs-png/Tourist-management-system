import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const statusClass = {
  pending: 'text-bg-warning',
  confirmed: 'text-bg-success',
  rejected: 'text-bg-danger',
  cancelled: 'text-bg-secondary'
};

function formatBookingDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString();
}

function AdminBookings() {
  const [token, setToken] = useState(() => window.localStorage.getItem('adminToken'));
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    apiRequest('/api/admin/bookings', { token, signal: controller.signal })
      .then((result) => setBookings(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  async function updateStatus(booking, status) {
    setError('');
    setNotice('');
    setUpdatingId(booking._id);
    try {
      const result = await apiRequest(`/api/admin/bookings/${booking._id}/status`, {
        method: 'PATCH',
        token,
        body: { status }
      });
      setBookings((current) =>
        current.map((item) => item._id === booking._id ? result.data : item)
      );
      setNotice(`Booking request ${status}.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingId(null);
    }
  }

  function signOut() {
    window.localStorage.removeItem('adminToken');
    setToken(null);
    setBookings([]);
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly Admin</a>
          {token ? (
            <div className="d-flex flex-wrap gap-2">
              <a className="btn btn-light btn-sm" href="/admin/dashboard">Admin Dashboard</a>
              <a className="btn btn-outline-light btn-sm" href="/admin">Tourist places</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/packages">Tour packages</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/hotels">Hotels</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/transport">Transport</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/users">Users</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/reports">Reports</a>
              <a className="btn btn-outline-light btn-sm" href="/">View site</a>
              <button className="btn btn-light btn-sm" type="button" onClick={signOut}>
                Sign out
              </button>
            </div>
          ) : (
            <a className="btn btn-outline-light btn-sm" href="/admin">Admin sign in</a>
          )}
        </div>
      </nav>
      <section className="container py-5">
        {!token ? (
          <div className="alert alert-info">
            Sign in as an admin to review booking requests. <a href="/admin">Admin sign in</a>.
          </div>
        ) : (
          <>
            <div className="mb-4">
              <p className="eyebrow text-success mb-2">BOOKING MANAGEMENT</p>
              <h1 className="display-6 fw-bold mb-2">Booking requests</h1>
              <p className="text-secondary mb-0">
                Review traveler details and confirm or reject pending requests.
              </p>
            </div>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}
            {loading && <p className="text-secondary" role="status">Loading booking requests…</p>}
            {!loading && !error && bookings.length === 0 && (
              <div className="empty-state rounded-3 p-4 text-center">
                <p className="fw-semibold mb-1">No booking requests yet</p>
                <p className="text-secondary mb-0">New traveler requests will appear here.</p>
              </div>
            )}
            <div className="d-grid gap-3">
              {bookings.map((booking) => (
                <article className="card border-0 shadow-sm" key={booking._id}>
                  <div className="card-body p-4">
                    <div className="d-flex flex-column flex-lg-row justify-content-between gap-3">
                      <div>
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                          <h2 className="h5 mb-0">{booking.packageTitle}</h2>
                          <span className={`badge ${statusClass[booking.status] || 'text-bg-secondary'}`}>
                            {booking.status}
                          </span>
                        </div>
                        <p className="mb-1">
                          Traveler: {booking.user?.name || 'Account unavailable'}
                          {booking.user?.email ? ` (${booking.user.email})` : ''}
                        </p>
                        <p className="text-secondary mb-1">
                          Trip date: {formatBookingDate(booking.startDate)} · {booking.travelers}{' '}
                          {booking.travelers === 1 ? 'traveler' : 'travelers'}
                        </p>
                        <p className="text-secondary mb-2">
                          Total: {booking.currency} {Number(booking.totalPrice).toFixed(2)}
                        </p>
                        {booking.specialRequests && (
                          <p className="small mb-0">
                            Special requests: {booking.specialRequests}
                          </p>
                        )}
                      </div>
                      {booking.status === 'pending' && (
                        <div className="d-flex align-items-start gap-2">
                          <button
                            className="btn btn-success btn-sm"
                            type="button"
                            disabled={updatingId === booking._id}
                            onClick={() => updateStatus(booking, 'confirmed')}
                          >
                            Confirm
                          </button>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            type="button"
                            disabled={updatingId === booking._id}
                            onClick={() => updateStatus(booking, 'rejected')}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default AdminBookings;
