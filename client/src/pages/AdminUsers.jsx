import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

function formatJoinDate(value) {
  return new Date(value).toLocaleDateString();
}

function AdminUsers() {
  const [token, setToken] = useState(() => window.localStorage.getItem('adminToken'));
  const [users, setUsers] = useState([]);
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 0 });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(pagination.page),
      limit: String(pagination.limit)
    });
    if (query) params.set('q', query);

    setLoading(true);
    setError('');
    apiRequest(`/api/admin/users?${params}`, { token, signal: controller.signal })
      .then((result) => {
        setUsers(result.data);
        setPagination(result.pagination);
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [pagination.page, pagination.limit, query, token]);

  function searchUsers(event) {
    event.preventDefault();
    setPagination((current) => ({ ...current, page: 1 }));
    setQuery(queryInput.trim());
  }

  function signOut() {
    window.localStorage.removeItem('adminToken');
    setToken(null);
    setUsers([]);
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly Admin</a>
          {token ? (
            <div className="d-flex flex-wrap gap-2">
              <a className="btn btn-light btn-sm" href="/admin/dashboard">Admin Dashboard</a>
              <a className="btn btn-outline-light btn-sm" href="/admin">Tourist places</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/bookings">Bookings</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/packages">Packages</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/reports">Reports</a>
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
            Sign in as an admin to view user accounts. <a href="/admin">Admin sign in</a>.
          </div>
        ) : (
          <>
            <div className="mb-4">
              <p className="eyebrow text-success mb-2">ACCOUNT MANAGEMENT</p>
              <h1 className="display-6 fw-bold mb-2">User details</h1>
              <p className="text-secondary mb-0">
                Review account names, email addresses, join dates, and booking counts.
              </p>
            </div>
            <div className="alert alert-secondary">
              Passwords and personal emergency-contact details are not included in this directory.
            </div>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            <form className="row g-2 mb-4" onSubmit={searchUsers}>
              <div className="col-sm-8 col-md-6">
                <label className="visually-hidden" htmlFor="admin-user-search">Search by name or email</label>
                <input
                  className="form-control"
                  id="admin-user-search"
                  type="search"
                  maxLength="100"
                  placeholder="Search by name or email"
                  value={queryInput}
                  onChange={(event) => setQueryInput(event.target.value)}
                />
              </div>
              <div className="col-auto">
                <button className="btn btn-success" type="submit">Search</button>
              </div>
              {query && (
                <div className="col-auto">
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    onClick={() => {
                      setQueryInput('');
                      setQuery('');
                      setPagination((current) => ({ ...current, page: 1 }));
                    }}
                  >
                    Clear
                  </button>
                </div>
              )}
            </form>

            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 mb-0">Accounts</h2>
              <span className="badge text-bg-light">{pagination.total} total</span>
            </div>
            {loading && <p className="text-secondary" role="status">Loading user accounts…</p>}
            {!loading && !error && users.length === 0 && (
              <div className="empty-state rounded-3 p-4 text-center">
                <p className="fw-semibold mb-1">No matching user accounts</p>
                <p className="text-secondary mb-0">Try another name or email search.</p>
              </div>
            )}
            {users.length > 0 && (
              <>
                <div className="table-responsive bg-white rounded-3 shadow-sm">
                  <table className="table table-hover align-middle mb-0">
                    <thead>
                      <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Email</th>
                        <th scope="col">Joined</th>
                        <th scope="col">Bookings</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id}>
                          <td className="fw-semibold">{user.name}</td>
                          <td><a href={`mailto:${user.email}`}>{user.email}</a></td>
                          <td>{formatJoinDate(user.joinedAt)}</td>
                          <td>{user.bookingCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <nav className="d-flex justify-content-between align-items-center mt-3" aria-label="User results pages">
                  <span className="small text-secondary">
                    Page {pagination.page} of {Math.max(pagination.pages, 1)}
                  </span>
                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-outline-secondary btn-sm"
                      type="button"
                      disabled={loading || pagination.page <= 1}
                      onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}
                    >
                      Previous
                    </button>
                    <button
                      className="btn btn-outline-secondary btn-sm"
                      type="button"
                      disabled={loading || pagination.page >= pagination.pages}
                      onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}
                    >
                      Next
                    </button>
                  </div>
                </nav>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default AdminUsers;
