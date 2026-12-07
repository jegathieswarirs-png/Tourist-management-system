import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const modeLabels = {
  bus: 'Bus',
  train: 'Train',
  flight: 'Flight',
  ferry: 'Ferry',
  metro: 'Metro',
  taxi: 'Taxi',
  other: 'Other'
};

function Transport() {
  const [places, setPlaces] = useState([]);
  const [placesError, setPlacesError] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [placesReloadKey, setPlacesReloadKey] = useState(0);
  const isLoggedIn = Boolean(window.localStorage.getItem('userToken'));

  useEffect(() => {
    const controller = new AbortController();
    setPlacesError('');
    apiRequest('/api/places', { signal: controller.signal })
      .then((result) => setPlaces(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setPlacesError(requestError.message);
      });
    return () => controller.abort();
  }, [placesReloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const query = destinationId
      ? `?destinationId=${encodeURIComponent(destinationId)}`
      : '';
    apiRequest(`/api/transport${query}`, { signal: controller.signal })
      .then((result) => setOptions(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [destinationId, reloadKey]);

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex flex-wrap gap-2">
            <a className="btn btn-outline-light btn-sm" href="/packages">Packages</a>
            <a className="btn btn-outline-light btn-sm" href="/weather">Weather</a>
            <a className="btn btn-outline-light btn-sm" href="/maps">Maps</a>
            <a className="btn btn-outline-light btn-sm" href="/transport">Transport</a>
            <a className="btn btn-outline-light btn-sm" href={isLoggedIn ? '/bookings' : '/login'}>
              {isLoggedIn ? 'My bookings' : 'Sign in'}
            </a>
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <div className="mb-4">
          <p className="eyebrow text-success mb-2">PLAN YOUR JOURNEY</p>
          <h1 className="display-6 fw-bold mb-2">Transport information</h1>
          <p className="text-secondary mb-0">
            Review manually maintained travel options for each destination.
          </p>
        </div>
        <div className="row align-items-end mb-4">
          <div className="col-md-6 col-lg-5">
            <label className="form-label" htmlFor="transport-place-filter">Filter by destination</label>
            <select
              className="form-select"
              id="transport-place-filter"
              value={destinationId}
              onChange={(event) => setDestinationId(event.target.value)}
            >
              <option value="">All destinations</option>
              {places.map((place) => (
                <option key={place._id} value={place._id}>
                  {place.name} — {place.city}, {place.country}
                </option>
              ))}
            </select>
          </div>
        </div>
        {placesError && (
          <div className="alert alert-danger" role="alert">
            <p className="mb-2">Could not load destinations: {placesError}</p>
            <button
              className="btn btn-outline-danger btn-sm"
              type="button"
              onClick={() => setPlacesReloadKey((current) => current + 1)}
            >
              Reload destinations
            </button>
          </div>
        )}
        {error && (
          <div className="alert alert-danger" role="alert">
            <p className="mb-2">{error}</p>
            <button
              className="btn btn-outline-danger btn-sm"
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Try again
            </button>
          </div>
        )}
        {loading && <p className="text-secondary" role="status">Loading transport information…</p>}
        {!loading && !error && options.length === 0 && (
          <div className="empty-state rounded-3 p-4 text-center">
            <p className="fw-semibold mb-1">No transport information available</p>
            <p className="text-secondary mb-0">Please check back later.</p>
          </div>
        )}
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-4">
          {options.map((option) => (
            <div className="col" key={option._id}>
              <article className="card h-100 border-0 shadow-sm">
                <div className="card-body d-flex flex-column p-4">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <h2 className="h5 mb-0">{option.provider}</h2>
                    <span className="badge text-bg-light">{modeLabels[option.mode]}</span>
                  </div>
                  <p className="text-secondary mb-3">
                    {option.origin} to {option.destination.name}, {option.destination.city}
                  </p>
                  {option.estimatedDuration && (
                    <p className="small mb-2">Estimated duration: {option.estimatedDuration}</p>
                  )}
                  {option.estimatedPrice !== null && (
                    <p className="small mb-2">
                      Estimated price: {option.currency} {Number(option.estimatedPrice).toFixed(2)}
                    </p>
                  )}
                  {option.schedule && <p className="small mb-2">{option.schedule}</p>}
                  {option.notes && <p className="small text-secondary mb-3">{option.notes}</p>}
                  <div className="mt-auto d-flex flex-wrap gap-2">
                    {option.bookingUrl && (
                      <a
                        className="btn btn-success btn-sm"
                        href={option.bookingUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Visit provider
                      </a>
                    )}
                    {option.contactPhone && (
                      <a className="btn btn-outline-success btn-sm" href={`tel:${option.contactPhone}`}>
                        Call provider
                      </a>
                    )}
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default Transport;
