import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function BookingRequest() {
  const token = window.localStorage.getItem('userToken');
  const packageId = new URLSearchParams(window.location.search).get('packageId');
  const [tourPackage, setTourPackage] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [travelers, setTravelers] = useState('1');
  const [specialRequests, setSpecialRequests] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!token || !packageId) {
      setLoading(false);
      if (!packageId) setError('Choose a tour package before requesting a booking.');
      return undefined;
    }

    const controller = new AbortController();
    apiRequest(`/api/packages/${packageId}`, { signal: controller.signal })
      .then((result) => setTourPackage(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, packageId]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/bookings', {
        method: 'POST',
        token,
        body: {
          tourPackageId: packageId,
          startDate,
          travelers: Number(travelers),
          specialRequests
        }
      });
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex gap-2">
            <a className="btn btn-outline-light btn-sm" href="/packages">Tour packages</a>
            {token && <a className="btn btn-outline-light btn-sm" href="/bookings">My bookings</a>}
          </div>
        </div>
      </nav>
      <section className="container py-5">
        {!token ? (
          <div className="login-card card border-0 shadow-sm mx-auto">
            <div className="card-body p-4">
              <h1 className="h4">Sign in to request a trip</h1>
              <p className="text-secondary">Your booking requests are saved to your account.</p>
              <a
                className="btn btn-success"
                href={`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`}
              >
                Sign in or create an account
              </a>
            </div>
          </div>
        ) : submitted ? (
          <div className="login-card card border-0 shadow-sm mx-auto">
            <div className="card-body p-4 p-md-5">
              <p className="eyebrow text-success mb-2">REQUEST RECEIVED</p>
              <h1 className="h3 mb-3">Your booking request is pending</h1>
              <p className="text-secondary">
                You can review its status and details in your booking history.
              </p>
              <a className="btn btn-success" href="/bookings">View booking history</a>
            </div>
          </div>
        ) : (
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <p className="eyebrow text-success mb-2">BOOK A TRIP</p>
              <h1 className="h2 fw-bold mb-4">Request a booking</h1>
              {error && <div className="alert alert-danger" role="alert">{error}</div>}
              {loading ? (
                <p className="text-secondary" role="status">Loading package details…</p>
              ) : tourPackage ? (
                <div className="card border-0 shadow-sm">
                  <div className="card-body p-4 p-md-5">
                    <h2 className="h4">{tourPackage.title}</h2>
                    <p className="text-secondary">
                      {tourPackage.destinations
                        .map((place) => `${place.name}, ${place.city}`)
                        .join(' · ')}
                    </p>
                    <p>{tourPackage.description}</p>
                    <p className="fw-semibold">
                      {tourPackage.currency} {Number(tourPackage.price).toFixed(2)} per traveler
                    </p>
                    <hr className="my-4" />
                    <form onSubmit={handleSubmit}>
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label" htmlFor="booking-date">Trip start date</label>
                          <input
                            className="form-control"
                            id="booking-date"
                            type="date"
                            min={getLocalDateString(new Date(Date.now() + 86400000))}
                            required
                            value={startDate}
                            onChange={(event) => setStartDate(event.target.value)}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label" htmlFor="booking-travelers">Travelers</label>
                          <input
                            className="form-control"
                            id="booking-travelers"
                            type="number"
                            min="1"
                            max={tourPackage.maxGroupSize}
                            step="1"
                            required
                            value={travelers}
                            onChange={(event) => setTravelers(event.target.value)}
                          />
                          <div className="form-text">
                            Up to {tourPackage.maxGroupSize} travelers per request.
                          </div>
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="booking-requests">
                            Special requests <span className="text-secondary">(optional)</span>
                          </label>
                          <textarea
                            className="form-control"
                            id="booking-requests"
                            rows="3"
                            maxLength="500"
                            value={specialRequests}
                            onChange={(event) => setSpecialRequests(event.target.value)}
                          />
                        </div>
                      </div>
                      <p className="mt-3 mb-4">
                        Estimated total: <strong>
                          {tourPackage.currency}{' '}
                          {(Number(tourPackage.price) * Number(travelers || 0)).toFixed(2)}
                        </strong>
                      </p>
                      <button className="btn btn-success" type="submit" disabled={submitting}>
                        {submitting ? 'Sending request…' : 'Send booking request'}
                      </button>
                    </form>
                  </div>
                </div>
              ) : !error ? (
                <div className="alert alert-warning">This tour package is not available.</div>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default BookingRequest;
