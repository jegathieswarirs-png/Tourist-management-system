import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyForm = {
  title: '',
  description: '',
  destinations: [],
  durationDays: '1',
  price: '',
  currency: 'USD',
  maxGroupSize: '12',
  imageUrl: ''
};

function AdminPackages() {
  const [token, setToken] = useState(() => window.localStorage.getItem('adminToken'));
  const [places, setPlaces] = useState([]);
  const [packages, setPackages] = useState([]);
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
      apiRequest('/api/packages', { token, signal: controller.signal })
    ])
      .then(([placeResult, packageResult]) => {
        setPlaces(placeResult.data);
        setPackages(packageResult.data);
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

  function handleDestinationsChange(event) {
    const destinations = Array.from(
      event.target.selectedOptions,
      (option) => option.value
    );
    setForm((current) => ({ ...current, destinations }));
  }

  function startEditing(tourPackage) {
    setEditingId(tourPackage._id);
    setForm({
      title: tourPackage.title,
      description: tourPackage.description,
      destinations: tourPackage.destinations.map((place) => place._id),
      durationDays: String(tourPackage.durationDays),
      price: String(tourPackage.price),
      currency: tourPackage.currency,
      maxGroupSize: String(tourPackage.maxGroupSize),
      imageUrl: tourPackage.imageUrl || ''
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
      durationDays: Number(form.durationDays),
      price: Number(form.price),
      maxGroupSize: Number(form.maxGroupSize)
    };

    try {
      await apiRequest(
        editingId ? `/api/packages/${editingId}` : '/api/packages',
        {
          method: editingId ? 'PATCH' : 'POST',
          token,
          body
        }
      );
      setNotice(editingId ? 'Tour package updated.' : 'Tour package added.');
      cancelEditing();
      const result = await apiRequest('/api/packages', { token });
      setPackages(result.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deletePackage(tourPackage) {
    if (!window.confirm(`Delete "${tourPackage.title}"? This cannot be undone.`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/packages/${tourPackage._id}`, { method: 'DELETE', token });
      setPackages((current) => current.filter((item) => item._id !== tourPackage._id));
      setNotice(`${tourPackage.title} was deleted.`);
      if (editingId === tourPackage._id) cancelEditing();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem('adminToken');
    setToken(null);
    setPackages([]);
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
        <section className="container py-5">
          <div className="alert alert-info">
            Sign in through the <a href="/admin">admin page</a> to manage tour packages.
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
            <a className="btn btn-outline-light btn-sm" href="/admin">Tourist places</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/hotels">Hotels</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/transport">Transport</a>
            <a className="btn btn-outline-light btn-sm" href="/admin/bookings">Bookings</a>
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
          <h1 className="display-6 fw-bold mb-2">Tour packages</h1>
          <p className="text-secondary mb-0">
            Build packages from your saved tourist places.
          </p>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}

        {places.length === 0 && !loading && (
          <div className="alert alert-info">
            Add at least one tourist place before creating a tour package.{' '}
            <a href="/admin">Manage tourist places</a>
          </div>
        )}

        <div className="row g-4 align-items-start">
          <div className="col-lg-5">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <h2 className="h5 mb-3">{editingId ? 'Edit package' : 'Add a package'}</h2>
                <form onSubmit={handleSubmit}>
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label" htmlFor="package-title">Package name</label>
                      <input className="form-control" id="package-title" name="title" maxLength="120" required value={form.title} onChange={handleFieldChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="package-description">Description</label>
                      <textarea className="form-control" id="package-description" name="description" rows="3" maxLength="2000" required value={form.description} onChange={handleFieldChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="package-destinations">Tourist places</label>
                      <select className="form-select" id="package-destinations" name="destinations" multiple required value={form.destinations} onChange={handleDestinationsChange} size="4">
                        {places.map((place) => (
                          <option key={place._id} value={place._id}>
                            {place.name} — {place.city}, {place.country}
                          </option>
                        ))}
                      </select>
                      <div className="form-text">Use Ctrl (Windows) or Command (Mac) to select multiple places.</div>
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="package-duration">Duration (days)</label>
                      <input className="form-control" id="package-duration" name="durationDays" type="number" min="1" max="365" step="1" required value={form.durationDays} onChange={handleFieldChange} />
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="package-group-size">Max group size</label>
                      <input className="form-control" id="package-group-size" name="maxGroupSize" type="number" min="1" max="1000" step="1" required value={form.maxGroupSize} onChange={handleFieldChange} />
                    </div>
                    <div className="col-sm-8">
                      <label className="form-label" htmlFor="package-price">Price per traveler</label>
                      <input className="form-control" id="package-price" name="price" type="number" min="0" max="1000000000" step="0.01" required value={form.price} onChange={handleFieldChange} />
                    </div>
                    <div className="col-sm-4">
                      <label className="form-label" htmlFor="package-currency">Currency</label>
                      <input className="form-control text-uppercase" id="package-currency" name="currency" minLength="3" maxLength="3" pattern="[A-Za-z]{3}" required value={form.currency} onChange={handleFieldChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="package-image">Image URL <span className="text-secondary">(optional)</span></label>
                      <input className="form-control" id="package-image" name="imageUrl" type="url" maxLength="2048" value={form.imageUrl} onChange={handleFieldChange} />
                    </div>
                  </div>
                  <div className="d-flex gap-2 mt-4">
                    <button className="btn btn-success" type="submit" disabled={saving || places.length === 0}>
                      {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add package'}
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
              <h2 className="h5 mb-0">Saved packages</h2>
              <span className="badge text-bg-light">{packages.length}</span>
            </div>
            {loading && <p className="text-secondary">Loading tour packages…</p>}
            {!loading && packages.length === 0 && (
              <div className="empty-state rounded-3 p-4 text-center">
                <p className="fw-semibold mb-1">No packages yet</p>
                <p className="text-secondary mb-0">Create a package from one or more destinations.</p>
              </div>
            )}
            <div className="d-grid gap-3">
              {packages.map((tourPackage) => (
                <article className="card border-0 shadow-sm" key={tourPackage._id}>
                  <div className="card-body p-4">
                    <div className="d-flex flex-column flex-sm-row justify-content-between gap-3">
                      <div>
                        <h3 className="h5 mb-1">{tourPackage.title}</h3>
                        <p className="text-secondary mb-2">
                          {tourPackage.destinations
                            .map((place) => `${place.name} (${place.city})`)
                            .join(' · ')}
                        </p>
                        <p className="mb-2">{tourPackage.description}</p>
                        <p className="small text-secondary mb-0">
                          {tourPackage.durationDays} days · {tourPackage.currency}{' '}
                          {Number(tourPackage.price).toFixed(2)} per traveler · Up to{' '}
                          {tourPackage.maxGroupSize} travelers
                        </p>
                      </div>
                      <div className="d-flex align-items-start gap-2">
                        <button className="btn btn-outline-success btn-sm" type="button" onClick={() => startEditing(tourPackage)}>
                          Edit
                        </button>
                        <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => deletePackage(tourPackage)}>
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

export default AdminPackages;
