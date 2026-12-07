import { useEffect, useState } from 'react';
import AdminPlaces from './pages/AdminPlaces.jsx';
import AdminPackages from './pages/AdminPackages.jsx';
import AdminBookings from './pages/AdminBookings.jsx';
import AdminHotels from './pages/AdminHotels.jsx';
import Packages from './pages/Packages.jsx';
import Transport from './pages/Transport.jsx';
import AdminTransport from './pages/AdminTransport.jsx';
import Weather from './pages/Weather.jsx';
import Maps from './pages/Maps.jsx';
import TravelChecklist from './pages/TravelChecklist.jsx';
import TripSharing from './pages/TripSharing.jsx';
import SharedTrip from './pages/SharedTrip.jsx';
import EmergencyContacts from './pages/EmergencyContacts.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import AdminReports from './pages/AdminReports.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import BookingHistory from './pages/BookingHistory.jsx';
import BookingRequest from './pages/BookingRequest.jsx';
import UserAccount from './pages/UserAccount.jsx';
import { getApiHealth } from './services/api.js';

function HomePage() {
  const [apiStatus, setApiStatus] = useState({
    state: 'checking',
    message: 'Checking the server connection…'
  });
  const isLoggedIn = Boolean(window.localStorage.getItem('userToken'));
  const isAdminLoggedIn = Boolean(window.localStorage.getItem('adminToken'));

  useEffect(() => {
    const controller = new AbortController();

    getApiHealth(controller.signal)
      .then((result) => {
        setApiStatus({ state: 'connected', message: result.message });
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setApiStatus({
            state: 'error',
            message: 'Could not reach the API. Make sure the backend is running.'
          });
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <main className="app-shell">
      <nav className="navbar navbar-expand-lg navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex align-items-center gap-3">
            <span className="navbar-text">Your journey, thoughtfully planned</span>
            <a className="btn btn-outline-light btn-sm" href="/packages">Packages</a>
            <a className="btn btn-outline-light btn-sm" href="/transport">Transport</a>
            <a className="btn btn-outline-light btn-sm" href="/weather">Weather</a>
            <a className="btn btn-outline-light btn-sm" href="/maps">Maps</a>
            <a className="btn btn-outline-light btn-sm" href="/checklist">Checklist</a>
            <a className="btn btn-outline-light btn-sm" href="/emergency-contacts">Emergency contacts</a>
            <a className="btn btn-outline-light btn-sm" href="/sharing">Share a trip</a>
            <a className="btn btn-outline-light btn-sm" href={isLoggedIn ? '/bookings' : '/login'}>
              {isLoggedIn ? 'My bookings' : 'Sign in'}
            </a>
            {isAdminLoggedIn ? (
              <a className="btn btn-warning btn-sm fw-semibold" href="/admin/dashboard">
                Admin Dashboard
              </a>
            ) : (
              <a className="btn btn-outline-light btn-sm" href="/admin">Admin</a>
            )}
          </div>
        </div>
      </nav>

      <section className="hero-section">
        <div className="container py-5">
          <div className="row align-items-center min-vh-50">
            <div className="col-lg-8 py-5">
              <p className="eyebrow mb-3">TOURISM MANAGEMENT SYSTEM</p>
              <h1 className="display-3 fw-bold mb-4">
                Make room for <span className="text-highlight">somewhere new.</span>
              </h1>
              <p className="lead hero-copy mb-4">
                Discover destinations, organize the details, and make every trip
                easier to plan.
              </p>
              <a className="btn btn-light btn-lg px-4" href="/packages">
                Explore packages
              </a>
              <p className="small mt-3 mb-0 hero-note">
                Browse tour packages curated around memorable destinations.
              </p>
            </div>
            <div className="col-lg-4 pb-5">
              <div className="connection-card card border-0 shadow-sm">
                <div className="card-body p-4">
                  <p className="text-uppercase small fw-semibold text-secondary mb-2">
                    Setup check
                  </p>
                  <h2 className="h5 mb-3">Backend connection</h2>
                  <div className="d-flex align-items-start gap-2">
                    <span
                      className={`status-dot status-${apiStatus.state}`}
                      aria-hidden="true"
                    />
                    <p className="mb-0" role="status" aria-live="polite">
                      {apiStatus.message}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function App() {
  const sharedTripMatch = window.location.pathname.match(/^\/shared-trips\/([^/]+)$/);
  if (sharedTripMatch) return <SharedTrip token={decodeURIComponent(sharedTripMatch[1])} />;
  if (window.location.pathname === '/admin/dashboard') return <AdminDashboard />;
  if (window.location.pathname === '/admin/bookings') return <AdminBookings />;
  if (window.location.pathname === '/admin/users') return <AdminUsers />;
  if (window.location.pathname === '/admin/reports') return <AdminReports />;
  if (window.location.pathname === '/admin/hotels') return <AdminHotels />;
  if (window.location.pathname === '/admin/transport') return <AdminTransport />;
  if (window.location.pathname === '/admin/packages') return <AdminPackages />;
  if (window.location.pathname === '/admin') return <AdminPlaces />;
  if (window.location.pathname === '/packages') return <Packages />;
  if (window.location.pathname === '/transport') return <Transport />;
  if (window.location.pathname === '/weather') return <Weather />;
  if (window.location.pathname === '/maps') return <Maps />;
  if (window.location.pathname === '/checklist') return <TravelChecklist />;
  if (window.location.pathname === '/emergency-contacts') return <EmergencyContacts />;
  if (window.location.pathname === '/sharing') return <TripSharing />;
  if (window.location.pathname === '/register' || window.location.pathname === '/login') {
    return <UserAccount />;
  }
  if (window.location.pathname === '/bookings/new') return <BookingRequest />;
  if (window.location.pathname === '/bookings') return <BookingHistory />;
  return <HomePage />;
}

export default App;
