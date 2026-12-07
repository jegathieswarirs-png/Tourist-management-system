import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

function formatForecastDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function Weather() {
  const [places, setPlaces] = useState([]);
  const [destinationId, setDestinationId] = useState('');
  const [weather, setWeather] = useState(null);
  const [placesError, setPlacesError] = useState('');
  const [error, setError] = useState('');
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const isLoggedIn = Boolean(window.localStorage.getItem('userToken'));

  useEffect(() => {
    const controller = new AbortController();
    setLoadingPlaces(true);
    setPlacesError('');
    apiRequest('/api/places', { signal: controller.signal })
      .then((result) => {
        setPlaces(result.data);
        const firstWithCoordinates = result.data.find(
          (place) => Number.isFinite(place.latitude) && Number.isFinite(place.longitude)
        );
        if (firstWithCoordinates) setDestinationId(String(firstWithCoordinates._id));
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setPlacesError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingPlaces(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!destinationId) {
      setWeather(null);
      setLoadingWeather(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoadingWeather(true);
    setError('');
    setWeather(null);
    apiRequest(`/api/weather/${encodeURIComponent(destinationId)}`, {
      signal: controller.signal
    })
      .then((result) => setWeather(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingWeather(false);
      });
    return () => controller.abort();
  }, [destinationId, reloadKey]);

  const selectedPlace = places.find((place) => String(place._id) === destinationId);
  const hasCoordinates =
    selectedPlace &&
    Number.isFinite(selectedPlace.latitude) &&
    Number.isFinite(selectedPlace.longitude);

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex flex-wrap gap-2">
            <a className="btn btn-outline-light btn-sm" href="/packages">Packages</a>
            <a className="btn btn-outline-light btn-sm" href="/transport">Transport</a>
            <a className="btn btn-outline-light btn-sm" href="/maps">Maps</a>
            <a className="btn btn-outline-light btn-sm" href={isLoggedIn ? '/bookings' : '/login'}>
              {isLoggedIn ? 'My bookings' : 'Sign in'}
            </a>
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <div className="mb-4">
          <p className="eyebrow text-success mb-2">WEATHER FORECAST</p>
          <h1 className="display-6 fw-bold mb-2">Weather information</h1>
          <p className="text-secondary mb-0">
            Current conditions and a five-day forecast for your destination.
          </p>
        </div>

        <div className="row align-items-end mb-4">
          <div className="col-md-6 col-lg-5">
            <label className="form-label" htmlFor="weather-place">Choose a destination</label>
            <select
              className="form-select"
              id="weather-place"
              value={destinationId}
              onChange={(event) => setDestinationId(event.target.value)}
              disabled={loadingPlaces}
            >
              <option value="">Select a destination</option>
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
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        )}
        {loadingPlaces && <p className="text-secondary" role="status">Loading destinations…</p>}
        {!loadingPlaces && places.length === 0 && !placesError && (
          <div className="empty-state rounded-3 p-4 text-center">
            <p className="fw-semibold mb-1">No destinations available yet</p>
            <p className="text-secondary mb-0">Please check back later.</p>
          </div>
        )}
        {!loadingPlaces && selectedPlace && !hasCoordinates && (
          <div className="alert alert-info">
            Weather needs this destination's coordinates. Ask an admin to add latitude and
            longitude in <a href="/admin">Tourist Places</a>.
          </div>
        )}
        {error && (
          <div className="alert alert-danger" role="alert">
            <p className="mb-2">{error}</p>
            <button
              className="btn btn-outline-danger btn-sm"
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              disabled={!hasCoordinates}
            >
              Try again
            </button>
          </div>
        )}
        {loadingWeather && <p className="text-secondary" role="status">Loading weather forecast…</p>}
        {weather && (
          <>
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4 p-md-5">
                <div className="d-flex flex-column flex-md-row justify-content-between gap-3">
                  <div>
                    <p className="eyebrow text-success mb-2">{weather.destination.city}, {weather.destination.country}</p>
                    <h2 className="h3 mb-2">{weather.current.description}</h2>
                    <p className="display-4 fw-semibold mb-0">
                      {weather.current.temperatureC}°C
                    </p>
                    <p className="text-secondary mb-0">
                      Feels like {weather.current.apparentTemperatureC}°C
                    </p>
                  </div>
                  <div className="weather-metrics">
                    <p><span className="text-secondary">Humidity</span><strong>{weather.current.relativeHumidity}%</strong></p>
                    <p><span className="text-secondary">Wind</span><strong>{weather.current.windSpeedKph} km/h</strong></p>
                    <p className="mb-0"><span className="text-secondary">Precipitation</span><strong>{weather.current.precipitationMm} mm</strong></p>
                  </div>
                </div>
              </div>
            </div>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="h5 mb-0">Five-day forecast</h2>
              <span className="small text-secondary">{weather.timezone}</span>
            </div>
            <div className="row row-cols-2 row-cols-md-3 row-cols-lg-5 g-3">
              {weather.forecast.map((day) => (
                <div className="col" key={day.date}>
                  <article className="card h-100 border-0 shadow-sm">
                    <div className="card-body p-3">
                      <h3 className="small fw-semibold">{formatForecastDate(day.date)}</h3>
                      <p className="small text-secondary">{day.description}</p>
                      <p className="mb-0">
                        <strong>{day.maximumTemperatureC}°</strong>
                        <span className="text-secondary"> / {day.minimumTemperatureC}°C</span>
                      </p>
                    </div>
                  </article>
                </div>
              ))}
            </div>
            <p className="small text-secondary mt-4">
              Weather data by{' '}
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>.
              Forecasts can change; confirm conditions before travel.
            </p>
          </>
        )}
      </section>
    </main>
  );
}

export default Weather;
