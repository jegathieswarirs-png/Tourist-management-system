import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyReport = {
  filters: { from: '', to: '' },
  summary: {
    totalBookings: 0,
    totalUsers: 0,
    bookingsByStatus: { pending: 0, confirmed: 0, rejected: 0, cancelled: 0 },
    confirmedRevenueByCurrency: []
  },
  topPackages: []
};
const statuses = [
  ['pending', 'Pending', 'text-bg-warning'],
  ['confirmed', 'Confirmed', 'text-bg-success'],
  ['rejected', 'Rejected', 'text-bg-danger'],
  ['cancelled', 'Cancelled', 'text-bg-secondary']
];

function AdminReports() {
  const [token, setToken] = useState(() => window.localStorage.getItem('adminToken'));
  const [dateInput, setDateInput] = useState({ from: '', to: '' });
  const [filters, setFilters] = useState({ from: '', to: '' });
  const [report, setReport] = useState(emptyReport);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);

    setLoading(true);
    setError('');
    apiRequest(`/api/admin/reports${params.size ? `?${params}` : ''}`, {
      token,
      signal: controller.signal
    })
      .then((result) => setReport(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, token]);

  function applyFilters(event) {
    event.preventDefault();
    setFilters({ ...dateInput });
  }

  function clearFilters() {
    setDateInput({ from: '', to: '' });
    setFilters({ from: '', to: '' });
  }

  function signOut() {
    window.localStorage.removeItem('adminToken');
    setToken(null);
    setReport(emptyReport);
  }

  const { summary } = report;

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
              <a className="btn btn-outline-light btn-sm" href="/admin/users">Users</a>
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
            Sign in as an admin to view reports. <a href="/admin">Admin sign in</a>.
          </div>
        ) : (
          <>
            <div className="mb-4">
              <p className="eyebrow text-success mb-2">PERFORMANCE OVERVIEW</p>
              <h1 className="display-6 fw-bold mb-2">Reports</h1>
              <p className="text-secondary mb-0">
                Review booking activity and confirmed revenue by booking request date.
              </p>
            </div>
            <form className="card border-0 shadow-sm mb-4" onSubmit={applyFilters}>
              <div className="card-body">
                <div className="row g-3 align-items-end">
                  <div className="col-sm-5 col-md-3">
                    <label className="form-label" htmlFor="report-from">From</label>
                    <input
                      className="form-control"
                      id="report-from"
                      type="date"
                      value={dateInput.from}
                      max={dateInput.to || undefined}
                      onChange={(event) => setDateInput((current) => ({ ...current, from: event.target.value }))}
                    />
                  </div>
                  <div className="col-sm-5 col-md-3">
                    <label className="form-label" htmlFor="report-to">To</label>
                    <input
                      className="form-control"
                      id="report-to"
                      type="date"
                      value={dateInput.to}
                      min={dateInput.from || undefined}
                      onChange={(event) => setDateInput((current) => ({ ...current, to: event.target.value }))}
                    />
                  </div>
                  <div className="col-auto">
                    <button className="btn btn-success" type="submit">Apply dates</button>
                  </div>
                  {(filters.from || filters.to) && (
                    <div className="col-auto">
                      <button className="btn btn-outline-secondary" type="button" onClick={clearFilters}>
                        Clear dates
                      </button>
                    </div>
                  )}
                </div>
                <p className="form-text mb-0 mt-2">
                  Date filters apply to when booking requests were created. Registered user count is all-time.
                </p>
              </div>
            </form>

            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {loading && <p className="text-secondary" role="status">Loading report…</p>}
            {!error && (
              <>
                <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-5 g-3 mb-4">
                  <div className="col">
                    <div className="card border-0 shadow-sm h-100">
                      <div className="card-body">
                        <p className="small text-secondary mb-1">Bookings</p>
                        <p className="h3 mb-0">{summary.totalBookings}</p>
                      </div>
                    </div>
                  </div>
                  <div className="col">
                    <div className="card border-0 shadow-sm h-100">
                      <div className="card-body">
                        <p className="small text-secondary mb-1">Registered users</p>
                        <p className="h3 mb-0">{summary.totalUsers}</p>
                      </div>
                    </div>
                  </div>
                  {statuses.map(([key, label, badgeClass]) => (
                    <div className="col" key={key}>
                      <div className="card border-0 shadow-sm h-100">
                        <div className="card-body">
                          <p className="small text-secondary mb-2">{label} bookings</p>
                          <span className={`badge ${badgeClass}`}>{summary.bookingsByStatus[key]}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="row g-4">
                  <div className="col-lg-5">
                    <section className="card border-0 shadow-sm h-100">
                      <div className="card-body p-4">
                        <h2 className="h5 mb-1">Confirmed revenue</h2>
                        <p className="small text-secondary mb-3">Totals are kept separate by currency.</p>
                        {summary.confirmedRevenueByCurrency.length ? (
                          <div className="d-grid gap-2">
                            {summary.confirmedRevenueByCurrency.map((entry) => (
                              <div className="d-flex justify-content-between border-bottom pb-2" key={entry.currency}>
                                <span>{entry.currency}</span>
                                <span className="fw-semibold">
                                  {entry.currency} {Number(entry.total).toFixed(2)}
                                  <span className="small text-secondary fw-normal"> · {entry.bookings} bookings</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-secondary mb-0">No confirmed bookings in this period.</p>
                        )}
                      </div>
                    </section>
                  </div>
                  <div className="col-lg-7">
                    <section className="card border-0 shadow-sm h-100">
                      <div className="card-body p-4">
                        <h2 className="h5 mb-3">Top packages by booking requests</h2>
                        {report.topPackages.length ? (
                          <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                              <thead>
                                <tr>
                                  <th scope="col">Package</th>
                                  <th scope="col">Bookings</th>
                                  <th scope="col">Confirmed</th>
                                </tr>
                              </thead>
                              <tbody>
                                {report.topPackages.map((tourPackage) => (
                                  <tr key={tourPackage.title}>
                                    <td>{tourPackage.title}</td>
                                    <td>{tourPackage.bookingCount}</td>
                                    <td>{tourPackage.confirmedBookingCount}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-secondary mb-0">No booking activity in this period.</p>
                        )}
                      </div>
                    </section>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default AdminReports;
