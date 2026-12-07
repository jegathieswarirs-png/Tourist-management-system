import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyForm = {
  mode: 'bus',
  provider: '',
  origin: '',
  destination: '',
  estimatedDuration: '',
  estimatedPrice: '',
  currency: 'USD',
  schedule: '',
  bookingUrl: '',
  contactPhone: '',
  notes: ''
};

function AdminTransport() {
  const [token, setToken] = useState(() => window.localStorage.getItem('adminToken'));
  const [places, setPlaces] = useState([]);
  const [options, setOptions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      apiRequest('/api/places', { token, signal: controller.signal }),
      apiRequest('/api/transport', { token, signal: controller.signal })
    ])
      .then(([placeResult, optionResult]) => {
        setPlaces(placeResult.data);
        setOptions(optionResult.data);
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function startEditing(option) {
    setEditingId(option._id);
    setForm({
      mode: option.mode,
      provider: option.provider,
      origin: option.origin,
      destination: option.destination._id,
      estimatedDuration: option.estimatedDuration || '',
      estimatedPrice: option.estimatedPrice === null ? '' : String(option.estimatedPrice),
      currency: option.currency || 'USD',
      schedule: option.schedule || '',
      bookingUrl: option.bookingUrl || '',
      contactPhone: option.contactPhone || '',
      notes: option.notes || ''
    });
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const body = {
      ...form,
      estimatedPrice: form.estimatedPrice === '' ? null : Number(form.estimatedPrice)
    };

    try {
      await apiRequest(
        editingId ? `/api/transport/${editingId}` : '/api/transport',
        {
          method: editingId ? 'PATCH' : 'POST',
          token,
          body
        }
      );
      setNotice(editingId ? 'Transport option updated.' : 'Transport option added.');
      cancelEditing();
      const result = await apiRequest('/api/transport', { token });
      setOptions(result.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteOption(option) {
    if (!window.confirm(`Delete ${option.provider} from this destination?`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/transport/${option._id}`, { method: 'DELETE', token });
      setOptions((current) => current.filter((item) => item._id !== option._id));
      setNotice('Transport option deleted.');
      if (editingId === option._id) cancelEditing();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function signOut() {
    window.localStorage.removeItem('adminToken');
    setToken(null);
    setOptions([]);
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly Admin</a>
          {token ? (
            <div className="d-flex flex-wrap gap-2">
              <a className="btn btn-light btn-sm" href="/admin/dashboard">Admin Dashboard</a>
              <a className="btn btn-outline-light btn-sm" href="/admin">Places</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/packages">Packages</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/hotels">Hotels</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/bookings">Bookings</a>
              <a className="btn btn-outline-light btn-sm" href="/">View site</a>
              <button className="btn btn-light btn-sm" type="button" onClick={signOut}>Sign out</button>
            </div>
          ) : (
            <a className="btn btn-outline-light btn-sm" href="/admin">Admin sign in</a>
          )}
        </div>
      </nav>
      <section className="container py-5">
        {!token ? (
          <div className="alert alert-info">
            Sign in as an admin to manage transport options. <a href="/admin">Admin sign in</a>.
          </div>
        ) : (
          <>
            <div className="mb-4">
              <p className="eyebrow text-success mb-2">TRAVEL INFORMATION</p>
              <h1 className="display-6 fw-bold mb-2">Transport options</h1>
              <p className="text-secondary mb-0">Manage manually curated ways to reach destinations.</p>
            </div>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}
            {places.length === 0 && !loading && (
              <div className="alert alert-info">
                Add a tourist place before adding transport information.{' '}
                <a href="/admin">Manage tourist places</a>
              </div>
            )}
            <div className="row g-4 align-items-start">
              <div className="col-lg-5">
                <div className="card border-0 shadow-sm">
                  <div className="card-body p-4">
                    <h2 className="h5 mb-3">{editingId ? 'Edit transport option' : 'Add transport option'}</h2>
                    <form onSubmit={handleSubmit}>
                      <div className="row g-3">
                        <div className="col-sm-6">
                          <label className="form-label" htmlFor="transport-mode">Transport type</label>
                          <select className="form-select" id="transport-mode" name="mode" value={form.mode} onChange={handleFieldChange}>
                            <option value="bus">Bus</option>
                            <option value="train">Train</option>
                            <option value="flight">Flight</option>
                            <option value="ferry">Ferry</option>
                            <option value="metro">Metro</option>
                            <option value="taxi">Taxi</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <div className="col-sm-6">
                          <label className="form-label" htmlFor="transport-provider">Provider</label>
                          <input className="form-control" id="transport-provider" name="provider" maxLength="120" required value={form.provider} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="transport-origin">Origin</label>
                          <input className="form-control" id="transport-origin" name="origin" maxLength="120" required value={form.origin} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="transport-destination">Destination tourist place</label>
                          <select className="form-select" id="transport-destination" name="destination" required value={form.destination} onChange={handleFieldChange}>
                            <option value="">Select a destination</option>
                            {places.map((place) => (
                              <option key={place._id} value={place._id}>
                                {place.name} — {place.city}, {place.country}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-sm-6">
                          <label className="form-label" htmlFor="transport-duration">Estimated duration <span className="text-secondary">(optional)</span></label>
                          <input className="form-control" id="transport-duration" name="estimatedDuration" maxLength="100" value={form.estimatedDuration} onChange={handleFieldChange} />
                        </div>
                        <div className="col-sm-6">
                          <label className="form-label" htmlFor="transport-price">Estimated price <span className="text-secondary">(optional)</span></label>
                          <input className="form-control" id="transport-price" name="estimatedPrice" type="number" min="0" max="100000000" step="0.01" value={form.estimatedPrice} onChange={handleFieldChange} />
                        </div>
                        <div className="col-sm-4">
                          <label className="form-label" htmlFor="transport-currency">Currency</label>
                          <input className="form-control text-uppercase" id="transport-currency" name="currency" minLength="3" maxLength="3" pattern="[A-Za-z]{3}" required value={form.currency} onChange={handleFieldChange} />
                        </div>
                        <div className="col-sm-8">
                          <label className="form-label" htmlFor="transport-phone">Contact phone <span className="text-secondary">(optional)</span></label>
                          <input className="form-control" id="transport-phone" name="contactPhone" type="tel" maxLength="40" value={form.contactPhone} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="transport-schedule">Schedule information <span className="text-secondary">(optional)</span></label>
                          <textarea className="form-control" id="transport-schedule" name="schedule" rows="2" maxLength="500" value={form.schedule} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="transport-booking-url">Booking website <span className="text-secondary">(optional)</span></label>
                          <input className="form-control" id="transport-booking-url" name="bookingUrl" type="url" maxLength="2048" value={form.bookingUrl} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="transport-notes">Notes <span className="text-secondary">(optional)</span></label>
                          <textarea className="form-control" id="transport-notes" name="notes" rows="2" maxLength="1000" value={form.notes} onChange={handleFieldChange} />
                        </div>
                      </div>
                      <div className="d-flex gap-2 mt-4">
                        <button className="btn btn-success" type="submit" disabled={saving || places.length === 0}>
                          {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add option'}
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
                  <h2 className="h5 mb-0">Saved transport options</h2>
                  <span className="badge text-bg-light">{options.length}</span>
                </div>
                {loading && <p className="text-secondary">Loading transport options…</p>}
                {!loading && options.length === 0 && (
                  <div className="empty-state rounded-3 p-4 text-center">
                    <p className="fw-semibold mb-1">No transport options yet</p>
                    <p className="text-secondary mb-0">Add an option using the form.</p>
                  </div>
                )}
                <div className="d-grid gap-3">
                  {options.map((option) => (
                    <article className="card border-0 shadow-sm" key={option._id}>
                      <div className="card-body p-4">
                        <div className="d-flex flex-column flex-sm-row justify-content-between gap-3">
                          <div>
                            <h3 className="h5 mb-1">{option.provider}</h3>
                            <p className="text-secondary mb-2">
                              {option.mode} · {option.origin} to {option.destination.name}
                            </p>
                            {option.estimatedDuration && <p className="small mb-1">Duration: {option.estimatedDuration}</p>}
                            {option.estimatedPrice !== null && (
                              <p className="small mb-1">
                                Estimated price: {option.currency} {Number(option.estimatedPrice).toFixed(2)}
                              </p>
                            )}
                            {option.schedule && <p className="small text-secondary mb-0">{option.schedule}</p>}
                          </div>
                          <div className="d-flex align-items-start gap-2">
                            <button className="btn btn-outline-success btn-sm" type="button" onClick={() => startEditing(option)}>
                              Edit
                            </button>
                            <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => deleteOption(option)}>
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
          </>
        )}
      </section>
    </main>
  );
}

export default AdminTransport;
