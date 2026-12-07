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

function BookingHistory() {
  const [token, setToken] = useState(() => window.localStorage.getItem('userToken'));
  const [bookings, setBookings] = useState([]);
  const [reviewsByBooking, setReviewsByBooking] = useState({});
  const [reviewForms, setReviewForms] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    Promise.all([
      apiRequest('/api/bookings', { token, signal: controller.signal }),
      apiRequest('/api/reviews/mine', { token, signal: controller.signal })
    ])
      .then(([bookingResult, reviewResult]) => {
        setBookings(bookingResult.data);
        setReviewsByBooking(Object.fromEntries(
          reviewResult.data.map((review) => [String(review.bookingId), review])
        ));
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  async function cancelBooking(booking) {
    if (!window.confirm(`Cancel the request for "${booking.packageTitle}"?`)) return;
    setError('');
    setNotice('');
    try {
      const result = await apiRequest(`/api/bookings/${booking._id}/cancel`, {
        method: 'PATCH',
        token
      });
      setBookings((current) =>
        current.map((item) => item._id === booking._id ? result.data : item)
      );
      setNotice('Booking request cancelled.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function updateReviewForm(bookingId, field, value) {
    setReviewForms((current) => ({
      ...current,
      [bookingId]: { rating: '5', comment: '', ...current[bookingId], [field]: value }
    }));
  }

  async function saveReview(booking) {
    const existingReview = reviewsByBooking[booking._id];
    const form = reviewForms[booking._id] || {
      rating: existingReview?.rating || '5',
      comment: existingReview?.comment || ''
    };
    setError('');
    setNotice('');
    try {
      const result = await apiRequest(
        existingReview ? `/api/reviews/review/${existingReview.id}` : `/api/reviews/${booking._id}`,
        {
          method: existingReview ? 'PATCH' : 'POST',
          token,
          body: { rating: Number(form.rating), comment: form.comment }
        }
      );
      setReviewsByBooking((current) => ({
        ...current,
        [booking._id]: result.data
      }));
      setReviewForms((current) => ({
        ...current,
        [booking._id]: { rating: String(result.data.rating), comment: result.data.comment }
      }));
      setNotice(existingReview ? 'Your review was updated.' : 'Thank you for sharing your review.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeReview(booking) {
    const review = reviewsByBooking[booking._id];
    if (!review || !window.confirm('Delete your review for this trip?')) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/reviews/review/${review.id}`, { method: 'DELETE', token });
      setReviewsByBooking((current) => {
        const next = { ...current };
        delete next[booking._id];
        return next;
      });
      setReviewForms((current) => {
        const next = { ...current };
        delete next[booking._id];
        return next;
      });
      setNotice('Your review was deleted.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function signOut() {
    window.localStorage.removeItem('userToken');
    setToken(null);
    setBookings([]);
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex gap-2">
            <a className="btn btn-outline-light btn-sm" href="/packages">Tour packages</a>
            <a className="btn btn-outline-light btn-sm" href="/checklist">Checklist</a>
            <a className="btn btn-outline-light btn-sm" href="/emergency-contacts">Emergency contacts</a>
            <a className="btn btn-outline-light btn-sm" href="/sharing">Share a trip</a>
            {token ? (
              <button className="btn btn-light btn-sm" type="button" onClick={signOut}>
                Sign out
              </button>
            ) : (
              <a className="btn btn-outline-light btn-sm" href="/login">Sign in</a>
            )}
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <p className="eyebrow text-success mb-2">YOUR TRAVEL ACCOUNT</p>
        <h1 className="display-6 fw-bold mb-4">Booking history</h1>

        {!token ? (
          <div className="alert alert-info">
            Sign in to view your booking requests. <a href="/login">Sign in</a> or{' '}
            <a href="/register">create an account</a>.
          </div>
        ) : (
          <>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}
            {loading && <p className="text-secondary" role="status">Loading your bookings…</p>}
            {!loading && !error && bookings.length === 0 && (
              <div className="empty-state rounded-3 p-4 text-center">
                <p className="fw-semibold mb-1">No booking requests yet</p>
                <p className="text-secondary mb-3">Find a tour package to start planning.</p>
                <a className="btn btn-success" href="/packages">Browse packages</a>
              </div>
            )}
            <div className="d-grid gap-3">
              {bookings.map((booking) => (
                <article className="card border-0 shadow-sm" key={booking._id}>
                  <div className="card-body p-4">
                    <div className="d-flex flex-column flex-sm-row justify-content-between gap-3">
                      <div>
                        <div className="d-flex align-items-center gap-2 mb-2">
                          <h2 className="h5 mb-0">{booking.packageTitle}</h2>
                          <span className={`badge ${statusClass[booking.status] || 'text-bg-secondary'}`}>
                            {booking.status}
                          </span>
                        </div>
                        <p className="text-secondary mb-2">
                          Trip date: {formatBookingDate(booking.startDate)}
                        </p>
                        <p className="mb-1">
                          {booking.travelers} {booking.travelers === 1 ? 'traveler' : 'travelers'} ·{' '}
                          {booking.currency} {Number(booking.totalPrice).toFixed(2)}
                        </p>
                        {booking.specialRequests && (
                          <p className="small text-secondary mb-0">
                            Request: {booking.specialRequests}
                          </p>
                        )}
                        {booking.status === 'confirmed' && new Date(booking.startDate) <= new Date() && (
                          <div className="mt-3 border-top pt-3">
                            <h3 className="h6">
                              {reviewsByBooking[booking._id] ? 'Your review' : 'Rate this trip'}
                            </h3>
                            <div className="row g-2">
                              <div className="col-sm-3">
                                <label className="form-label small" htmlFor={`review-rating-${booking._id}`}>
                                  Rating
                                </label>
                                <select
                                  className="form-select form-select-sm"
                                  id={`review-rating-${booking._id}`}
                                  value={reviewForms[booking._id]?.rating ?? reviewsByBooking[booking._id]?.rating ?? '5'}
                                  onChange={(event) => updateReviewForm(booking._id, 'rating', event.target.value)}
                                >
                                  {[5, 4, 3, 2, 1].map((rating) => (
                                    <option key={rating} value={rating}>{rating} / 5</option>
                                  ))}
                                </select>
                              </div>
                              <div className="col-sm-9">
                                <label className="form-label small" htmlFor={`review-comment-${booking._id}`}>
                                  Your experience
                                </label>
                                <textarea
                                  className="form-control form-control-sm"
                                  id={`review-comment-${booking._id}`}
                                  rows="2"
                                  minLength="10"
                                  maxLength="1000"
                                  required
                                  value={reviewForms[booking._id]?.comment ?? reviewsByBooking[booking._id]?.comment ?? ''}
                                  onChange={(event) => updateReviewForm(booking._id, 'comment', event.target.value)}
                                  placeholder="Share at least 10 characters about your trip."
                                />
                              </div>
                              <div className="col-12 d-flex gap-2">
                                <button
                                  className="btn btn-success btn-sm"
                                  type="button"
                                  onClick={() => saveReview(booking)}
                                >
                                  {reviewsByBooking[booking._id] ? 'Update review' : 'Submit review'}
                                </button>
                                {reviewsByBooking[booking._id] && (
                                  <button
                                    className="btn btn-outline-danger btn-sm"
                                    type="button"
                                    onClick={() => removeReview(booking)}
                                  >
                                    Delete review
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      {booking.status === 'pending' && (
                        <div>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            type="button"
                            onClick={() => cancelBooking(booking)}
                          >
                            Cancel request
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

export default BookingHistory;
