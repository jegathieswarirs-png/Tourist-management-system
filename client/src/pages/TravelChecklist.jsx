import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyForm = { title: '', category: 'packing', notes: '' };
const categoryLabels = {
  packing: 'Packing',
  documents: 'Documents',
  health: 'Health',
  money: 'Money',
  other: 'Other'
};

function TravelChecklist() {
  const [token, setToken] = useState(() => window.localStorage.getItem('userToken'));
  const [items, setItems] = useState([]);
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
    apiRequest('/api/checklist', { token, signal: controller.signal })
      .then((result) => setItems(result.data))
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

  function startEditing(item) {
    setEditingId(item._id);
    setForm({ title: item.title, category: item.category, notes: item.notes || '' });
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
        editingId ? `/api/checklist/${editingId}` : '/api/checklist',
        {
          method: editingId ? 'PATCH' : 'POST',
          token,
          body: form
        }
      );
      if (editingId) {
        setItems((current) =>
          current.map((item) => item._id === editingId ? result.data : item)
        );
        setNotice('Checklist item updated.');
      } else {
        setItems((current) => [result.data, ...current]);
        setNotice('Checklist item added.');
      }
      cancelEditing();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleCompleted(item) {
    setError('');
    setNotice('');
    try {
      const result = await apiRequest(`/api/checklist/${item._id}`, {
        method: 'PATCH',
        token,
        body: { completed: !item.completed }
      });
      setItems((current) =>
        current.map((entry) => entry._id === item._id ? result.data : entry)
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteItem(item) {
    if (!window.confirm(`Delete "${item.title}" from your checklist?`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/checklist/${item._id}`, { method: 'DELETE', token });
      setItems((current) => current.filter((entry) => entry._id !== item._id));
      setNotice('Checklist item deleted.');
      if (editingId === item._id) cancelEditing();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function signOut() {
    window.localStorage.removeItem('userToken');
    setToken(null);
    setItems([]);
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex flex-wrap gap-2">
            <a className="btn btn-outline-light btn-sm" href="/packages">Packages</a>
            <a className="btn btn-outline-light btn-sm" href="/bookings">My bookings</a>
            <a className="btn btn-outline-light btn-sm" href="/emergency-contacts">Emergency contacts</a>
            {token ? (
              <button className="btn btn-light btn-sm" type="button" onClick={signOut}>Sign out</button>
            ) : (
              <a className="btn btn-outline-light btn-sm" href="/login">Sign in</a>
            )}
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <div className="mb-4">
          <p className="eyebrow text-success mb-2">YOUR TRAVEL ACCOUNT</p>
          <h1 className="display-6 fw-bold mb-2">Travel checklist</h1>
          <p className="text-secondary mb-0">Keep track of the things you need before your trip.</p>
        </div>
        {!token ? (
          <div className="alert alert-info">
            Sign in to manage your personal checklist.{' '}
            <a href={`/login?next=${encodeURIComponent('/checklist')}`}>Sign in</a> or{' '}
            <a href={`/register?next=${encodeURIComponent('/checklist')}`}>create an account</a>.
          </div>
        ) : (
          <>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}
            <div className="row g-4 align-items-start">
              <div className="col-lg-5">
                <div className="card border-0 shadow-sm">
                  <div className="card-body p-4">
                    <h2 className="h5 mb-3">{editingId ? 'Edit checklist item' : 'Add checklist item'}</h2>
                    <form onSubmit={handleSubmit}>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="checklist-title">Item</label>
                        <input
                          className="form-control"
                          id="checklist-title"
                          name="title"
                          maxLength="150"
                          required
                          value={form.title}
                          onChange={handleFieldChange}
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="checklist-category">Category</label>
                        <select
                          className="form-select"
                          id="checklist-category"
                          name="category"
                          value={form.category}
                          onChange={handleFieldChange}
                        >
                          {Object.entries(categoryLabels).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="checklist-notes">
                          Notes <span className="text-secondary">(optional)</span>
                        </label>
                        <textarea
                          className="form-control"
                          id="checklist-notes"
                          name="notes"
                          rows="3"
                          maxLength="500"
                          value={form.notes}
                          onChange={handleFieldChange}
                        />
                      </div>
                      <div className="d-flex gap-2">
                        <button className="btn btn-success" type="submit" disabled={saving}>
                          {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add item'}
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
                  <h2 className="h5 mb-0">My items</h2>
                  <span className="badge text-bg-light">{items.length}</span>
                </div>
                {loading && <p className="text-secondary" role="status">Loading checklist…</p>}
                {!loading && items.length === 0 && (
                  <div className="empty-state rounded-3 p-4 text-center">
                    <p className="fw-semibold mb-1">Your checklist is empty</p>
                    <p className="text-secondary mb-0">Add the first item using the form.</p>
                  </div>
                )}
                <div className="d-grid gap-3">
                  {items.map((item) => (
                    <article className="card border-0 shadow-sm" key={item._id}>
                      <div className="card-body d-flex align-items-start gap-3 p-4">
                        <input
                          className="form-check-input mt-1"
                          id={`checklist-${item._id}`}
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => toggleCompleted(item)}
                          aria-label={`Mark ${item.title} ${item.completed ? 'incomplete' : 'complete'}`}
                        />
                        <div className="flex-grow-1">
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            <label
                              className={`fw-semibold ${item.completed ? 'text-decoration-line-through text-secondary' : ''}`}
                              htmlFor={`checklist-${item._id}`}
                            >
                              {item.title}
                            </label>
                            <span className="badge text-bg-light">{categoryLabels[item.category]}</span>
                          </div>
                          {item.notes && <p className="small text-secondary mt-2 mb-0">{item.notes}</p>}
                        </div>
                        <div className="d-flex gap-2">
                          <button className="btn btn-outline-success btn-sm" type="button" onClick={() => startEditing(item)}>
                            Edit
                          </button>
                          <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => deleteItem(item)}>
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

export default TravelChecklist;
