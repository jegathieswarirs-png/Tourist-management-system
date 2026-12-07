import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const travelModes = [
  { value: 'driving', label: 'Driving' },
  { value: 'walking', label: 'Walking' },
  { value: 'transit', label: 'Public transit' },
  { value: 'bicycling', label: 'Bicycling' }
];

function placeQuery(place) {
  return [place.name, place.city, place.country].filter(Boolean).join(', ');
}

function searchUrl(place) {
  const url = new URL('https://www.google.com/maps/search/');
  url.searchParams.set('api', '1');
  url.searchParams.set('query', placeQuery(place));
  return url.toString();
}

function directionsUrl(place, travelMode) {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', placeQuery(place));
  url.searchParams.set('travelmode', travelMode);
  return url.toString();
}

function Maps() {
  const initialDestination = new URLSearchParams(window.location.search).get('destinationId') || '';
  const [places, setPlaces] = useState([]);
  const [destinationId, setDestinationId] = useState(initialDestination);
  const [travelMode, setTravelMode] = useState('driving');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const isLoggedIn = Boolean(window.localStorage.getItem('userToken'));

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/places', { signal: controller.signal })
      .then((result) => {
        setPlaces(result.data);
        const selectedExists = result.data.some(
          (place) => String(place._id) === initialDestination
        );
        if (!selectedExists && result.data.length > 0) {
          setDestinationId(String(result.data[0]._id));
        }
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [initialDestination]);

  const selectedPlace = places.find((place) => String(place._id) === destinationId);

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex flex-wrap gap-2">
            <a className="btn btn-outline-light btn-sm" href="/packages">Packages</a>
            <a className="btn btn-outline-light btn-sm" href="/weather">Weather</a>
            <a className="btn btn-outline-light btn-sm" href="/transport">Transport</a>
            <a className="btn btn-outline-light btn-sm" href={isLoggedIn ? '/bookings' : '/login'}>
              {isLoggedIn ? 'My bookings' : 'Sign in'}
            </a>
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <div className="mb-4">
          <p className="eyebrow text-success mb-2">PLAN YOUR ROUTE</p>
          <h1 className="display-6 fw-bold mb-2">Google Maps</h1>
          <p className="text-secondary mb-0">
            Search a destination or open directions in Google Maps.
          </p>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {loading && <p className="text-secondary" role="status">Loading destinations…</p>}
        {!loading && !error && places.length === 0 && (
          <div className="empty-state rounded-3 p-4 text-center">
            <p className="fw-semibold mb-1">No destinations available yet</p>
            <p className="text-secondary mb-0">Please check back later.</p>
          </div>
        )}
        {places.length > 0 && (
          <div className="row g-4 align-items-end mb-4">
            <div className="col-md-7 col-lg-6">
              <label className="form-label" htmlFor="maps-destination">Destination</label>
              <select
                className="form-select"
                id="maps-destination"
                value={destinationId}
                onChange={(event) => setDestinationId(event.target.value)}
              >
                {places.map((place) => (
                  <option key={place._id} value={place._id}>
                    {place.name} — {place.city}, {place.country}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-5 col-lg-4">
              <label className="form-label" htmlFor="maps-travel-mode">Travel mode</label>
              <select
                className="form-select"
                id="maps-travel-mode"
                value={travelMode}
                onChange={(event) => setTravelMode(event.target.value)}
              >
                {travelModes.map((mode) => (
                  <option key={mode.value} value={mode.value}>{mode.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}
        {selectedPlace && (
          <article className="card border-0 shadow-sm">
            <div className="card-body d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 p-4">
              <div>
                <h2 className="h4 mb-1">{selectedPlace.name}</h2>
                <p className="text-secondary mb-0">
                  {selectedPlace.city}, {selectedPlace.country}
                </p>
                {Number.isFinite(selectedPlace.latitude) &&
                  Number.isFinite(selectedPlace.longitude) && (
                    <p className="small text-secondary mt-2 mb-0">
                      Coordinates: {selectedPlace.latitude}, {selectedPlace.longitude}
                    </p>
                  )}
              </div>
              <div className="d-flex flex-wrap gap-2">
                <a
                  className="btn btn-outline-success"
                  href={searchUrl(selectedPlace)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Find on Google Maps
                </a>
                <a
                  className="btn btn-success"
                  href={directionsUrl(selectedPlace, travelMode)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Get directions
                </a>
              </div>
            </div>
          </article>
        )}
        <p className="small text-secondary mt-4">
          Google Maps opens in a new tab. No Google API key is needed for these links.
        </p>
      </section>
    </main>
  );
}

export default Maps;
