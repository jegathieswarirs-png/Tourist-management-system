import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api.js';

function formatTripDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString();
}

function TripSharing() {
  const [token, setToken] = useState(() => window.localStorage.getItem('userToken'));
  const [bookings, setBookings] = useState([]);
  const [shares, setShares] = useState([]);
  const [createdLinks, setCreatedLinks] = useState({});
  const [busyBookingId, setBusyBookingId] = useState('');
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
      apiRequest('/api/trip-shares', { token, signal: controller.signal })
    ])
      .then(([bookingResult, shareResult]) => {
        setBookings(bookingResult.data);
        setShares(shareResult.data);
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  const sharesByBooking = useMemo(
    () => new Map(shares.map((share) => [String(share.bookingId), share])),
    [shares]
  );

  async function createShare(booking) {
    setBusyBookingId(booking._id);
    setError('');
    setNotice('');
    try {
      const result = await apiRequest(`/api/trip-shares/${booking._id}`, {
        method: 'POST',
        token
      });
      setShares((current) => [result.data, ...current]);
      setCreatedLinks((current) => ({
        ...current,
        [booking._id]: `${window.location.origin}${result.data.shareUrl}`
      }));
      setNotice(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyBookingId('');
    }
  }

  async function revokeShare(share) {
    setBusyBookingId(String(share.bookingId));
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/trip-shares/${share.id}`, { method: 'DELETE', token });
      setShares((current) => current.filter((entry) => entry.id !== share.id));
      setCreatedLinks((current) => {
        const next = { ...current };
        delete next[String(share.bookingId)];
        return next;
      });
      setNotice('Share link revoked. You can create a new link for this trip.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyBookingId('');
    }
  }

  async function copyLink(bookingId) {
    const url = createdLinks[bookingId];
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setNotice('Share link copied to the clipboard.');
    } catch {
      setError('Could not access the clipboard. Select and copy the share link shown below.');
    }
  }

  function signOut() {
    window.localStorage.removeItem('userToken');
    setToken(null);
    setBookings([]);
    setShares([]);
    setCreatedLinks({});
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex flex-wrap gap-2">
            <a className="btn btn-outline-light btn-sm" href="/bookings">My bookings</a>
            <a className="btn btn-outline-light btn-sm" href="/checklist">Checklist</a>
            {token ? (
              <button className="btn btn-light btn-sm" type="button" onClick={signOut}>Sign out</button>
            ) : (
              <a className="btn btn-outline-light btn-sm" href="/login">Sign in</a>
            )}
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <p className="eyebrow text-success mb-2">PLAN TOGETHER</p>
        <h1 className="display-6 fw-bold mb-2">Share a trip</h1>
        <p className="text-secondary mb-4">
          Create a private link to share the basic details of a booking with your travel companions.
          You can revoke the link at any time.
        </p>

        {!token ? (
          <div className="alert alert-info">
            Sign in to share your trips.{' '}
            <a href={`/login?next=${encodeURIComponent('/sharing')}`}>Sign in</a> or{' '}
            <a href={`/register?next=${encodeURIComponent('/sharing')}`}>create an account</a>.
          </div>
        ) : (
          <>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}
            <div className="alert alert-warning">
              Share links are public to anyone who has the link. They do not include your name,
              booking price, or private requests. A link is shown only when first created; if you
              did not save it, revoke it and create a replacement.
            </div>
            {loading && <p className="text-secondary" role="status">Loading your bookings…</p>}
            {!loading && !error && bookings.length === 0 && (
              <div className="empty-state rounded-3 p-4 text-center">
                <p className="fw-semibold mb-1">No trips to share yet</p>
                <p className="text-secondary mb-3">Book a tour package to create a share link.</p>
                <a className="btn btn-success" href="/packages">Browse packages</a>
              </div>
            )}
            <div className="d-grid gap-3">
              {bookings.map((booking) => {
                const share = sharesByBooking.get(String(booking._id));
                const link = createdLinks[String(booking._id)];
                const isBusy = busyBookingId === String(booking._id);
                return (
                  <article className="card border-0 shadow-sm" key={booking._id}>
                    <div className="card-body p-4">
                      <div className="d-flex flex-column flex-md-row justify-content-between gap-3">
                        <div>
                          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                            <h2 className="h5 mb-0">{booking.packageTitle}</h2>
                            <span className="badge text-bg-light">{booking.status}</span>
                          </div>
                          <p className="text-secondary mb-0">
                            Trip date: {formatTripDate(booking.startDate)}
                          </p>
                        </div>
                        {!share ? (
                          <button
                            className="btn btn-success align-self-md-start"
                            type="button"
                            disabled={isBusy}
                            onClick={() => createShare(booking)}
                          >
                            {isBusy ? 'Creating…' : 'Create share link'}
                          </button>
                        ) : (
                          <div className="d-flex align-items-center gap-2 align-self-md-start">
                            <span className="badge text-bg-success">Link active</span>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              type="button"
                              disabled={isBusy}
                              onClick={() => revokeShare(share)}
                            >
                              {isBusy ? 'Revoking…' : 'Revoke'}
                            </button>
                          </div>
                        )}
                      </div>
                      {link && (
                        <div className="mt-3">
                          <label className="form-label small" htmlFor={`share-link-${booking._id}`}>
                            Copy this link now
                          </label>
                          <div className="input-group">
                            <input
                              className="form-control"
                              id={`share-link-${booking._id}`}
                              readOnly
                              value={link}
                              onFocus={(event) => event.target.select()}
                            />
                            <button
                              className="btn btn-outline-success"
                              type="button"
                              onClick={() => copyLink(String(booking._id))}
                            >
                              Copy
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default TripSharing;
