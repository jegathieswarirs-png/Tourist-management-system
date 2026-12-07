import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

function formatTripDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString();
}

function SharedTrip({ token }) {
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/api/trip-shares/shared/${encodeURIComponent(token)}`, {
      signal: controller.signal
    })
      .then((result) => setTrip(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  return (
    <main className="admin-shell min-vh-100">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <a className="btn btn-outline-light btn-sm" href="/packages">Explore packages</a>
        </div>
      </nav>
      <section className="container py-5">
        <p className="eyebrow text-success mb-2">SHARED TRIP</p>
        <h1 className="display-6 fw-bold mb-4">Trip details</h1>
        {loading && <p className="text-secondary" role="status">Loading trip details…</p>}
        {error && (
          <div className="alert alert-warning" role="alert">
            This trip link is invalid or has been revoked.
          </div>
        )}
        {trip && (
          <article className="card border-0 shadow-sm">
            <div className="card-body p-4 p-md-5">
              <span className="badge text-bg-light mb-3">{trip.status}</span>
              <h2 className="h3 fw-bold">{trip.packageTitle}</h2>
              <p className="text-secondary">Trip date: {formatTripDate(trip.startDate)}</p>
              <p>{trip.travelers} {trip.travelers === 1 ? 'traveler' : 'travelers'}</p>
              <h3 className="h5 mt-4">Destinations</h3>
              {trip.destinations.length ? (
                <ul className="list-group list-group-flush">
                  {trip.destinations.map((destination) => (
                    <li className="list-group-item px-0" key={`${destination.name}-${destination.city}`}>
                      <span className="fw-semibold">{destination.name}</span>
                      <span className="text-secondary"> · {destination.city}, {destination.country}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-secondary mb-0">No destination information is available.</p>
              )}
              <p className="small text-secondary mt-4 mb-0">
                Shared by a traveler using Roamly. This link does not show personal contact or payment details.
              </p>
            </div>
          </article>
        )}
      </section>
    </main>
  );
}

export default SharedTrip;
