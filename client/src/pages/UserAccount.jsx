import { useState } from 'react';
import { apiRequest } from '../services/api.js';

function getNextPath() {
  const requestedPath = new URLSearchParams(window.location.search).get('next');
  return requestedPath && requestedPath.startsWith('/') && !requestedPath.startsWith('//')
    ? requestedPath
    : '/bookings';
}

function UserAccount() {
  const isRegister = window.location.pathname === '/register';
  const nextPath = getNextPath();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await apiRequest(
        isRegister ? '/api/users/register' : '/api/users/login',
        {
          method: 'POST',
          body: form
        }
      );
      window.localStorage.setItem('userToken', result.token);
      window.location.assign(nextPath);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <a className="btn btn-outline-light btn-sm" href="/packages">Tour packages</a>
        </div>
      </nav>
      <section className="container login-wrap py-5">
        <div className="card border-0 shadow-sm login-card mx-auto">
          <div className="card-body p-4 p-md-5">
            <p className="eyebrow text-success mb-2">YOUR TRAVEL ACCOUNT</p>
            <h1 className="h3 mb-2">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
            <p className="text-secondary mb-4">
              {isRegister
                ? 'Create an account to request trips and view your booking history.'
                : 'Sign in to request trips and view your booking history.'}
            </p>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            <form onSubmit={handleSubmit}>
              {isRegister && (
                <div className="mb-3">
                  <label className="form-label" htmlFor="user-name">Full name</label>
                  <input
                    className="form-control"
                    id="user-name"
                    type="text"
                    autoComplete="name"
                    maxLength="100"
                    required
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, name: event.target.value }))
                    }
                  />
                </div>
              )}
              <div className="mb-3">
                <label className="form-label" htmlFor="user-email">Email</label>
                <input
                  className="form-control"
                  id="user-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </div>
              <div className="mb-4">
                <label className="form-label" htmlFor="user-password">Password</label>
                <input
                  className="form-control"
                  id="user-password"
                  type="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  minLength={isRegister ? 12 : undefined}
                  maxLength="128"
                  required
                  value={form.password}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, password: event.target.value }))
                  }
                />
                {isRegister && (
                  <div className="form-text">Use at least 12 characters.</div>
                )}
              </div>
              <button className="btn btn-success w-100" type="submit" disabled={submitting}>
                {submitting
                  ? 'Please wait…'
                  : isRegister
                    ? 'Create account'
                    : 'Sign in'}
              </button>
            </form>
            <p className="text-center small text-secondary mt-4 mb-0">
              {isRegister ? 'Already have an account?' : 'New to Roamly?'}{' '}
              <a
                href={`${isRegister ? '/login' : '/register'}?next=${encodeURIComponent(nextPath)}`}
              >
                {isRegister ? 'Sign in' : 'Create an account'}
              </a>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default UserAccount;
