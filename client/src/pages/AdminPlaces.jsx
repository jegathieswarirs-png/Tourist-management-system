import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyForm = {
  name: '',
  city: '',
  country: '',
  description: '',
  imageUrl: '',
  bestTimeToVisit: '',
  latitude: '',
  longitude: ''
};

function AdminPlaces() {
  const [token, setToken] = useState(() => window.localStorage.getItem('adminToken'));
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [places, setPlaces] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [configError, setConfigError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/auth/config', { signal: controller.signal })
      .then((result) => {
        if (typeof result.adminEmail === 'string') {
          setCredentials((current) => ({
            ...current,
            email: current.email || result.adminEmail
          }));
        }
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setConfigError('Could not load the default admin email. You can enter it manually.');
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();
    setLoading(true);
    apiRequest('/api/places', { token, signal: controller.signal })
      .then((result) => setPlaces(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: credentials
      });
      window.localStorage.setItem('adminToken', result.token);
      window.location.assign('/admin/dashboard');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function startEditing(place) {
    setEditingId(place._id);
    setForm({
      name: place.name,
      city: place.city,
      country: place.country,
      description: place.description,
      imageUrl: place.imageUrl || '',
      bestTimeToVisit: place.bestTimeToVisit || '',
      latitude: place.latitude === null ? '' : String(place.latitude),
      longitude: place.longitude === null ? '' : String(place.longitude)
    });
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handlePlaceSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const body = {
      ...form,
      latitude: form.latitude === '' ? null : Number(form.latitude),
      longitude: form.longitude === '' ? null : Number(form.longitude)
    };
    try {
      await apiRequest(
        editingId ? `/api/places/${editingId}` : '/api/places',
        {
          method: editingId ? 'PATCH' : 'POST',
          token,
          body
        }
      );
      setNotice(editingId ? 'Tourist place updated.' : 'Tourist place added.');
      cancelEditing();
      const result = await apiRequest('/api/places', { token });
      setPlaces(result.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deletePlace(place) {
    if (!window.confirm(`Delete "${place.name}"? This cannot be undone.`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/places/${place._id}`, { method: 'DELETE', token });
      setPlaces((current) => current.filter((item) => item._id !== place._id));
      setNotice(`${place.name} was deleted.`);
      if (editingId === place._id) cancelEditing();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem('adminToken');
    setToken(null);
    setPlaces([]);
    setError('');
    setNotice('');
    cancelEditing();
  }

  if (!token) {
    return (
      <main className="admin-shell">
        <nav className="navbar navbar-dark site-nav">
          <div className="container">
            <a className="navbar-brand fw-semibold" href="/">Roamly Admin</a>
            <a className="btn btn-outline-light btn-sm" href="/">Back to site</a>
          </div>
        </nav>
        <section className="container login-wrap py-5">
          <div className="card border-0 shadow-sm login-card mx-auto">
            <div className="card-body p-4 p-md-5">
              <p className="eyebrow text-success mb-2">ADMINISTRATION</p>
              <h1 className="h3 mb-2">Welcome back</h1>
              <p className="text-secondary mb-4">Sign in to manage tourist places.</p>
              {error && <div className="alert alert-danger" role="alert">{error}</div>}
              {configError && <div className="alert alert-warning" role="status">{configError}</div>}
              <form onSubmit={handleLogin}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="login-email">Email</label>
                  <input
                    className="form-control"
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    required
                    value={credentials.email}
                    onChange={(event) =>
                      setCredentials((current) => ({ ...current, email: event.target.value }))
                    }
                  />
                </div>
                <div className="mb-4">
                  <label className="form-label" htmlFor="login-password">Password</label>
                  <input
                    className="form-control"
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={credentials.password}
                    onChange={(event) =>
                      setCredentials((current) => ({ ...current, password: event.target.value }))
                    }
                  />
                </div>
                <button className="btn btn-success w-100" type="submit" disabled={loading}>
                  {loading ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly Admin</a>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <a className="btn btn-light btn-sm" href="/admin/dashboard">Admin Dashboard</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/packages">Tour packages</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/hotels">Hotels</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/transport">Transport</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/bookings">Bookings</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/users">Users</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/reports">Reports</a>
            <a className="btn btn-outline-light btn-sm" href="/">View site</a>
            <button className="btn btn-light btn-sm" type="button" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <div className="mb-4">
          <p className="eyebrow text-success mb-2">CONTENT MANAGEMENT</p>
          <h1 className="display-6 fw-bold mb-2">Tourist places</h1>
          <p className="text-secondary mb-0">Add, update, and remove destinations.</p>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}

        <div className="row g-4 align-items-start">
          <div className="col-lg-5">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <h2 className="h5 mb-3">{editingId ? 'Edit place' : 'Add a place'}</h2>
                <form onSubmit={handlePlaceSubmit}>
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label" htmlFor="place-name">Place name</label>
                      <input className="form-control" id="place-name" name="name" maxLength="100" required value={form.name} onChange={handleFieldChange} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="place-city">City</label>
                      <input className="form-control" id="place-city" name="city" maxLength="100" required value={form.city} onChange={handleFieldChange} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="place-country">Country</label>
                      <input className="form-control" id="place-country" name="country" maxLength="100" required value={form.country} onChange={handleFieldChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="place-description">Description</label>
                      <textarea className="form-control" id="place-description" name="description" rows="4" maxLength="2000" required value={form.description} onChange={handleFieldChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="place-image">Image URL <span className="text-secondary">(optional)</span></label>
                      <input className="form-control" id="place-image" name="imageUrl" type="url" maxLength="2048" value={form.imageUrl} onChange={handleFieldChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="place-season">Best time to visit <span className="text-secondary">(optional)</span></label>
                      <input className="form-control" id="place-season" name="bestTimeToVisit" maxLength="100" value={form.bestTimeToVisit} onChange={handleFieldChange} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="place-latitude">Latitude <span className="text-secondary">(for weather/maps)</span></label>
                      <input className="form-control" id="place-latitude" name="latitude" type="number" min="-90" max="90" step="any" value={form.latitude} onChange={handleFieldChange} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="place-longitude">Longitude</label>
                      <input className="form-control" id="place-longitude" name="longitude" type="number" min="-180" max="180" step="any" value={form.longitude} onChange={handleFieldChange} />
                    </div>
                  </div>
                  <div className="d-flex gap-2 mt-4">
                    <button className="btn btn-success" type="submit" disabled={saving}>
                      {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add place'}
                    </button>
                    {editingId && (
                      <button className="btn btn-outline-secondary" type="button" onClick={cancelEditing}>
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="h5 mb-0">Saved destinations</h2>
              <span className="badge text-bg-light">{places.length}</span>
            </div>
            {loading && <p className="text-secondary">Loading tourist places…</p>}
            {!loading && places.length === 0 && (
              <div className="empty-state rounded-3 p-4 text-center">
                <p className="fw-semibold mb-1">No places yet</p>
                <p className="text-secondary mb-0">Add the first destination using the form.</p>
              </div>
            )}
            <div className="d-grid gap-3">
              {places.map((place) => (
                <article className="card border-0 shadow-sm" key={place._id}>
                  <div className="card-body p-4">
                    <div className="d-flex flex-column flex-sm-row justify-content-between gap-3">
                      <div>
                        <h3 className="h5 mb-1">{place.name}</h3>
                        <p className="text-secondary mb-2">{place.city}, {place.country}</p>
                        <p className="mb-2">{place.description}</p>
                        {place.bestTimeToVisit && (
                          <p className="small text-secondary mb-0">
                            Best time: {place.bestTimeToVisit}
                          </p>
                        )}
                      </div>
                      <div className="d-flex align-items-start gap-2">
                        <button className="btn btn-outline-success btn-sm" type="button" onClick={() => startEditing(place)}>
                          Edit
                        </button>
                        <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => deletePlace(place)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default AdminPlaces;
