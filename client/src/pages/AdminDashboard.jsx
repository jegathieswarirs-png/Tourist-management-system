function AdminDashboard() {
  const token = window.localStorage.getItem('adminToken');

  function signOut() {
    window.localStorage.removeItem('adminToken');
    window.location.assign('/admin');
  }

  const sections = [
    {
      title: 'Tour packages',
      description: 'Create and update the packages travelers can browse and book.',
      href: '/admin/packages',
      action: 'Manage packages'
    },
    {
      title: 'Transport',
      description: 'Maintain transport options and destination-specific travel details.',
      href: '/admin/transport',
      action: 'Manage transport'
    },
    {
      title: 'Users',
      description: 'Search registered accounts and review their booking activity.',
      href: '/admin/users',
      action: 'View users'
    },
    {
      title: 'Reports',
      description: 'Review booking totals, confirmed revenue, and popular packages.',
      href: '/admin/reports',
      action: 'View reports'
    }
  ];

  return (
    <main className="admin-shell min-vh-100">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/admin/dashboard">Roamly Admin</a>
          {token ? (
            <div className="d-flex flex-wrap gap-2">
              <a className="btn btn-light btn-sm" href="/admin/dashboard" aria-current="page">
                Admin Dashboard
              </a>
              <a className="btn btn-outline-light btn-sm" href="/admin">Places</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/hotels">Hotels</a>
              <a className="btn btn-outline-light btn-sm" href="/admin/bookings">Bookings</a>
              <a className="btn btn-outline-light btn-sm" href="/">View site</a>
              <button className="btn btn-outline-light btn-sm" type="button" onClick={signOut}>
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
            Sign in as an admin to open the dashboard. <a href="/admin">Admin sign in</a>.
          </div>
        ) : (
          <>
            <div className="mb-4">
              <p className="eyebrow text-success mb-2">ADMINISTRATION</p>
              <h1 className="display-6 fw-bold mb-2">Admin Dashboard</h1>
              <p className="text-secondary mb-0">
                Manage tourism content and review account and booking activity.
              </p>
            </div>
            <div className="row row-cols-1 row-cols-md-2 g-4">
              {sections.map((section) => (
                <div className="col" key={section.title}>
                  <article className="card h-100 border-0 shadow-sm">
                    <div className="card-body d-flex flex-column p-4">
                      <h2 className="h5">{section.title}</h2>
                      <p className="text-secondary flex-grow-1">{section.description}</p>
                      <a className="btn btn-success align-self-start" href={section.href}>
                        {section.action}
                      </a>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
