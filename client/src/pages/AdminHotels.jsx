import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyForm = {
  name: '',
  destination: '',
  address: '',
  starRating: '3',
  pricePerNight: '',
  currency: 'USD',
  amenities: '',
  contactPhone: '',
  website: '',
  imageUrl: ''
};

function AdminHotels() {
  const [token, setToken] = useState(() => window.localStorage.getItem('adminToken'));
  const [places, setPlaces] = useState([]);
  const [hotels, setHotels] = useState([]);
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
      apiRequest('/api/hotels', { token, signal: controller.signal })
    ])
      .then(([placeResult, hotelResult]) => {
        setPlaces(placeResult.data);
        setHotels(hotelResult.data);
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

  function startEditing(hotel) {
    setEditingId(hotel._id);
    setForm({
      name: hotel.name,
      destination: hotel.destination._id,
      address: hotel.address,
      starRating: String(hotel.starRating),
      pricePerNight: String(hotel.pricePerNight),
      currency: hotel.currency,
      amenities: hotel.amenities.join('\n'),
      contactPhone: hotel.contactPhone || '',
      website: hotel.website || '',
      imageUrl: hotel.imageUrl || ''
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
      starRating: Number(form.starRating),
      pricePerNight: Number(form.pricePerNight),
      amenities: form.amenities.split(/\r?\n/).map((value) => value.trim()).filter(Boolean)
    };

    try {
      await apiRequest(
        editingId ? `/api/hotels/${editingId}` : '/api/hotels',
        {
          method: editingId ? 'PATCH' : 'POST',
          token,
          body
        }
      );
      setNotice(editingId ? 'Hotel updated.' : 'Hotel added.');
      cancelEditing();
      const result = await apiRequest('/api/hotels', { token });
      setHotels(result.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteHotel(hotel) {
    if (!window.confirm(`Delete "${hotel.name}"? This cannot be undone.`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/hotels/${hotel._id}`, { method: 'DELETE', token });
      setHotels((current) => current.filter((item) => item._id !== hotel._id));
      setNotice(`${hotel.name} was deleted.`);
      if (editingId === hotel._id) cancelEditing();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function signOut() {
    window.localStorage.removeItem('adminToken');
    setToken(null);
    setHotels([]);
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
              <a className="btn btn-outline-light btn-sm" href="/admin/transport">Transport</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/bookings">Bookings</a>
              <a className="btn btn-outline-light btn-sm" href="/">View site</a>
              <button className="btn btn-light btn-sm" type="button" onClick={signOut}>
                Sign out
              </button>
            </div>
          ) : (
            <a className="btn btn-outline-light btn-sm" href="/admin">Admin sign in</a>
          )}
        </div>
      </nav>
      <section className="container py-5">
        {!token ? (
          <div className="alert alert-info">
            Sign in as an admin to manage hotels. <a href="/admin">Admin sign in</a>.
          </div>
        ) : (
          <>
            <div className="mb-4">
              <p className="eyebrow text-success mb-2">CONTENT MANAGEMENT</p>
              <h1 className="display-6 fw-bold mb-2">Hotels</h1>
              <p className="text-secondary mb-0">Manage accommodation near your destinations.</p>
            </div>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}
            {places.length === 0 && !loading && (
              <div className="alert alert-info">
                Add a tourist place before adding hotels. <a href="/admin">Manage tourist places</a>
              </div>
            )}
            <div className="row g-4 align-items-start">
              <div className="col-lg-5">
                <div className="card border-0 shadow-sm">
                  <div className="card-body p-4">
                    <h2 className="h5 mb-3">{editingId ? 'Edit hotel' : 'Add a hotel'}</h2>
                    <form onSubmit={handleSubmit}>
                      <div className="row g-3">
                        <div className="col-12">
                          <label className="form-label" htmlFor="hotel-name">Hotel name</label>
                          <input className="form-control" id="hotel-name" name="name" maxLength="120" required value={form.name} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="hotel-destination">Nearby tourist place</label>
                          <select className="form-select" id="hotel-destination" name="destination" required value={form.destination} onChange={handleFieldChange}>
                            <option value="">Select a destination</option>
                            {places.map((place) => (
                              <option key={place._id} value={place._id}>
                                {place.name} — {place.city}, {place.country}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="hotel-address">Address</label>
                          <input className="form-control" id="hotel-address" name="address" maxLength="300" required value={form.address} onChange={handleFieldChange} />
                        </div>
                        <div className="col-sm-6">
                          <label className="form-label" htmlFor="hotel-stars">Star rating</label>
                          <select className="form-select" id="hotel-stars" name="starRating" required value={form.starRating} onChange={handleFieldChange}>
                            {[1, 2, 3, 4, 5].map((rating) => (
                              <option key={rating} value={rating}>{rating} stars</option>
                            ))}
                          </select>
                        </div>
                        <div className="col-sm-6">
                          <label className="form-label" htmlFor="hotel-price">Price per night</label>
                          <input className="form-control" id="hotel-price" name="pricePerNight" type="number" min="0" max="100000000" step="0.01" required value={form.pricePerNight} onChange={handleFieldChange} />
                        </div>
                        <div className="col-sm-4">
                          <label className="form-label" htmlFor="hotel-currency">Currency</label>
                          <input className="form-control text-uppercase" id="hotel-currency" name="currency" minLength="3" maxLength="3" pattern="[A-Za-z]{3}" required value={form.currency} onChange={handleFieldChange} />
                        </div>
                        <div className="col-sm-8">
                          <label className="form-label" htmlFor="hotel-phone">Contact phone <span className="text-secondary">(optional)</span></label>
                          <input className="form-control" id="hotel-phone" name="contactPhone" type="tel" maxLength="40" value={form.contactPhone} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="hotel-amenities">Amenities <span className="text-secondary">(one per line)</span></label>
                          <textarea className="form-control" id="hotel-amenities" name="amenities" rows="3" value={form.amenities} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="hotel-website">Website <span className="text-secondary">(optional)</span></label>
                          <input className="form-control" id="hotel-website" name="website" type="url" maxLength="2048" value={form.website} onChange={handleFieldChange} />
                        </div>
                        <div className="col-12">
                          <label className="form-label" htmlFor="hotel-image">Image URL <span className="text-secondary">(optional)</span></label>
                          <input className="form-control" id="hotel-image" name="imageUrl" type="url" maxLength="2048" value={form.imageUrl} onChange={handleFieldChange} />
                        </div>
                      </div>
                      <div className="d-flex gap-2 mt-4">
                        <button className="btn btn-success" type="submit" disabled={saving || places.length === 0}>
                          {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add hotel'}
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
                  <h2 className="h5 mb-0">Saved hotels</h2>
                  <span className="badge text-bg-light">{hotels.length}</span>
                </div>
                {loading && <p className="text-secondary">Loading hotels…</p>}
                {!loading && hotels.length === 0 && (
                  <div className="empty-state rounded-3 p-4 text-center">
                    <p className="fw-semibold mb-1">No hotels yet</p>
                    <p className="text-secondary mb-0">Add a hotel using the form.</p>
                  </div>
                )}
                <div className="d-grid gap-3">
                  {hotels.map((hotel) => (
                    <article className="card border-0 shadow-sm" key={hotel._id}>
                      <div className="card-body p-4">
                        <div className="d-flex flex-column flex-sm-row justify-content-between gap-3">
                          <div>
                            <h3 className="h5 mb-1">{hotel.name}</h3>
                            <p className="text-secondary mb-2">
                              Near {hotel.destination.name}, {hotel.destination.city}
                            </p>
                            <p className="mb-1">{hotel.address}</p>
                            <p className="small text-secondary mb-2">
                              {hotel.starRating} stars · {hotel.currency}{' '}
                              {Number(hotel.pricePerNight).toFixed(2)} per night
                            </p>
                            {hotel.amenities.length > 0 && (
                              <p className="small mb-0">
                                Amenities: {hotel.amenities.join(', ')}
                              </p>
                            )}
                          </div>
                          <div className="d-flex align-items-start gap-2">
                            <button className="btn btn-outline-success btn-sm" type="button" onClick={() => startEditing(hotel)}>
                              Edit
                            </button>
                            <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => deleteHotel(hotel)}>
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

export default AdminHotels;
