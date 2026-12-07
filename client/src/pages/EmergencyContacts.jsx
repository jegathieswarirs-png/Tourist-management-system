import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyForm = { name: '', relationship: '', phone: '', email: '', notes: '' };

function EmergencyContacts() {
  const [token, setToken] = useState(() => window.localStorage.getItem('userToken'));
  const [contacts, setContacts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    apiRequest('/api/emergency-contacts', { token, signal: controller.signal })
      .then((result) => setContacts(result.data))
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

  function startEditing(contact) {
    setEditingId(contact._id);
    setForm({
      name: contact.name,
      relationship: contact.relationship,
      phone: contact.phone,
      email: contact.email || '',
      notes: contact.notes || ''
    });
    setError('');
    setNotice('');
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
    try {
      const result = await apiRequest(
        editingId ? `/api/emergency-contacts/${editingId}` : '/api/emergency-contacts',
        {
          method: editingId ? 'PATCH' : 'POST',
          token,
          body: form
        }
      );
      if (editingId) {
        setContacts((current) =>
          current.map((contact) => contact._id === editingId ? result.data : contact)
        );
        setNotice('Emergency contact updated.');
      } else {
        setContacts((current) => [result.data, ...current]);
        setNotice('Emergency contact added.');
      }
      cancelEditing();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteContact(contact) {
    if (!window.confirm(`Remove ${contact.name} from your emergency contacts?`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/emergency-contacts/${contact._id}`, { method: 'DELETE', token });
      setContacts((current) => current.filter((entry) => entry._id !== contact._id));
      setNotice('Emergency contact removed.');
      if (editingId === contact._id) cancelEditing();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function signOut() {
    window.localStorage.removeItem('userToken');
    setToken(null);
    setContacts([]);
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex flex-wrap gap-2">
            <a className="btn btn-outline-light btn-sm" href="/bookings">My bookings</a>
            <a className="btn btn-outline-light btn-sm" href="/checklist">Checklist</a>
            <a className="btn btn-outline-light btn-sm" href="/sharing">Share a trip</a>
            {token ? (
              <button className="btn btn-light btn-sm" type="button" onClick={signOut}>Sign out</button>
            ) : (
              <a className="btn btn-outline-light btn-sm" href="/login">Sign in</a>
            )}
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <p className="eyebrow text-success mb-2">YOUR TRAVEL ACCOUNT</p>
        <h1 className="display-6 fw-bold mb-2">Emergency contacts</h1>
        <p className="text-secondary mb-4">
          Save trusted people to contact if you need help while traveling.
        </p>

        {!token ? (
          <div className="alert alert-info">
            Sign in to manage your emergency contacts.{' '}
            <a href={`/login?next=${encodeURIComponent('/emergency-contacts')}`}>Sign in</a> or{' '}
            <a href={`/register?next=${encodeURIComponent('/emergency-contacts')}`}>create an account</a>.
          </div>
        ) : (
          <>
            <div className="alert alert-secondary">
              These details are personal to your account and are not displayed on public trip pages.
            </div>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}
            <div className="row g-4 align-items-start">
              <div className="col-lg-5">
                <div className="card border-0 shadow-sm">
                  <div className="card-body p-4">
                    <h2 className="h5 mb-3">{editingId ? 'Edit contact' : 'Add emergency contact'}</h2>
                    <form onSubmit={handleSubmit}>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="emergency-name">Contact name</label>
                        <input
                          className="form-control"
                          id="emergency-name"
                          name="name"
                          autoComplete="name"
                          maxLength="100"
                          required
                          value={form.name}
                          onChange={handleFieldChange}
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="emergency-relationship">Relationship</label>
                        <input
                          className="form-control"
                          id="emergency-relationship"
                          name="relationship"
                          maxLength="60"
                          placeholder="For example, parent or friend"
                          required
                          value={form.relationship}
                          onChange={handleFieldChange}
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="emergency-phone">Phone number</label>
                        <input
                          className="form-control"
                          id="emergency-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          maxLength="25"
                          placeholder="+1 555 123 4567"
                          required
                          value={form.phone}
                          onChange={handleFieldChange}
                        />
                        <div className="form-text">Include the country calling code for international travel.</div>
                      </div>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="emergency-email">
                          Email <span className="text-secondary">(optional)</span>
                        </label>
                        <input
                          className="form-control"
                          id="emergency-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          maxLength="254"
                          value={form.email}
                          onChange={handleFieldChange}
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="emergency-notes">
                          Notes <span className="text-secondary">(optional)</span>
                        </label>
                        <textarea
                          className="form-control"
                          id="emergency-notes"
                          name="notes"
                          rows="3"
                          maxLength="500"
                          value={form.notes}
                          onChange={handleFieldChange}
                        />
                      </div>
                      <div className="d-flex gap-2">
                        <button className="btn btn-success" type="submit" disabled={saving}>
                          {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add contact'}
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
                  <h2 className="h5 mb-0">Saved contacts</h2>
                  <span className="badge text-bg-light">{contacts.length}</span>
                </div>
                {loading && <p className="text-secondary" role="status">Loading contacts…</p>}
                {!loading && contacts.length === 0 && (
                  <div className="empty-state rounded-3 p-4 text-center">
                    <p className="fw-semibold mb-1">No emergency contacts saved</p>
                    <p className="text-secondary mb-0">Add a trusted contact using the form.</p>
                  </div>
                )}
                <div className="d-grid gap-3">
                  {contacts.map((contact) => (
                    <article className="card border-0 shadow-sm" key={contact._id}>
                      <div className="card-body d-flex flex-column flex-sm-row justify-content-between gap-3 p-4">
                        <div>
                          <h3 className="h6 mb-1">{contact.name}</h3>
                          <p className="small text-secondary mb-2">{contact.relationship}</p>
                          <p className="mb-1">
                            <a href={`tel:${contact.phone}`}>{contact.phone}</a>
                          </p>
                          {contact.email && <p className="mb-1"><a href={`mailto:${contact.email}`}>{contact.email}</a></p>}
                          {contact.notes && <p className="small text-secondary mt-2 mb-0">{contact.notes}</p>}
                        </div>
                        <div className="d-flex gap-2 align-self-start">
                          <button className="btn btn-outline-success btn-sm" type="button" onClick={() => startEditing(contact)}>
                            Edit
                          </button>
                          <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => deleteContact(contact)}>
                            Delete
                          </button>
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

export default EmergencyContacts;
