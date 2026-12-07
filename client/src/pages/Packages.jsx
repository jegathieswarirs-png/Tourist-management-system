import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

function Packages() {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [reviewsByPackage, setReviewsByPackage] = useState({});
  const [reviewLoading, setReviewLoading] = useState({});
  const [reviewErrors, setReviewErrors] = useState({});
  const [visibleReviews, setVisibleReviews] = useState({});
  const isLoggedIn = Boolean(window.localStorage.getItem('userToken'));

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/api/packages', { signal: controller.signal })
      .then((result) => setPackages(result.data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  async function toggleReviews(packageId) {
    if (visibleReviews[packageId]) {
      setVisibleReviews((current) => ({ ...current, [packageId]: false }));
      return;
    }
    setVisibleReviews((current) => ({ ...current, [packageId]: true }));
    if (reviewsByPackage[packageId] || reviewLoading[packageId]) return;

    setReviewLoading((current) => ({ ...current, [packageId]: true }));
    setReviewErrors((current) => ({ ...current, [packageId]: '' }));
    try {
      const result = await apiRequest(`/api/reviews/${packageId}`);
      setReviewsByPackage((current) => ({ ...current, [packageId]: result }));
    } catch (requestError) {
      setReviewErrors((current) => ({ ...current, [packageId]: requestError.message }));
    } finally {
      setReviewLoading((current) => ({ ...current, [packageId]: false }));
    }
  }

  return (
    <main className="admin-shell">
      <nav className="navbar navbar-dark site-nav">
        <div className="container">
          <a className="navbar-brand fw-semibold" href="/">Roamly</a>
          <div className="d-flex gap-2">
            <a className="btn btn-outline-light btn-sm" href="/">Home</a>
            <a className="btn btn-outline-light btn-sm" href="/transport">Transport</a>
            <a className="btn btn-outline-light btn-sm" href="/weather">Weather</a>
            <a className="btn btn-outline-light btn-sm" href="/maps">Maps</a>
            <a className="btn btn-outline-light btn-sm" href="/checklist">Checklist</a>
            <a className="btn btn-outline-light btn-sm" href="/emergency-contacts">Emergency contacts</a>
            <a className="btn btn-outline-light btn-sm" href="/sharing">Share a trip</a>
            <a className="btn btn-outline-light btn-sm" href={isLoggedIn ? '/bookings' : '/login'}>
              {isLoggedIn ? 'My bookings' : 'Sign in'}
            </a>
            <a className="btn btn-outline-light btn-sm" href="/admin">Admin</a>
          </div>
        </div>
      </nav>
      <section className="container py-5">
        <div className="mb-4">
          <p className="eyebrow text-success mb-2">FIND YOUR NEXT ADVENTURE</p>
          <h1 className="display-6 fw-bold mb-2">Tour packages</h1>
          <p className="text-secondary mb-0">
            Explore trip length, destinations, and prices before you plan.
          </p>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <p className="mb-2">{error}</p>
            <button
              className="btn btn-outline-danger btn-sm"
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Try again
            </button>
          </div>
        )}
        {loading && <p className="text-secondary" role="status">Loading tour packages…</p>}
        {!loading && !error && packages.length === 0 && (
          <div className="empty-state rounded-3 p-4 text-center">
            <p className="fw-semibold mb-1">No tour packages are available yet</p>
            <p className="text-secondary mb-0">Please check back soon.</p>
          </div>
        )}
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-4">
          {packages.map((tourPackage) => (
            <div className="col" key={tourPackage._id}>
              <article className="card h-100 border-0 shadow-sm">
                {tourPackage.imageUrl ? (
                  <img
                    className="card-img-top package-cover"
                    src={tourPackage.imageUrl}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <div className="package-cover package-cover-placeholder" aria-hidden="true" />
                )}
                <div className="card-body d-flex flex-column p-4">
                  <h2 className="h5">{tourPackage.title}</h2>
                  <p className="text-secondary small mb-3">
                    {tourPackage.destinations
                      .map((place) => `${place.name}, ${place.city}`)
                      .join(' · ')}
                  </p>
                  <p className="mb-4">{tourPackage.description}</p>
                  <div className="mt-auto border-top pt-3">
                    <div className="d-flex flex-wrap justify-content-between gap-2">
                      <span className="small text-secondary">
                        {tourPackage.durationDays} {tourPackage.durationDays === 1 ? 'day' : 'days'}
                      </span>
                      <span className="fw-semibold">
                        {tourPackage.currency} {Number(tourPackage.price).toFixed(2)}
                        <span className="small text-secondary fw-normal"> / traveler</span>
                      </span>
                    </div>
                    <p className="small text-secondary mt-2 mb-0">
                      Maximum group size: {tourPackage.maxGroupSize}
                    </p>
                    <button
                      className="btn btn-link btn-sm px-0 mt-2 text-decoration-none"
                      type="button"
                      aria-expanded={Boolean(visibleReviews[tourPackage._id])}
                      onClick={() => toggleReviews(tourPackage._id)}
                    >
                      {visibleReviews[tourPackage._id] ? 'Hide reviews' : 'Ratings & reviews'}
                    </button>
                    {visibleReviews[tourPackage._id] && (
                      <div className="border-top pt-3">
                        {reviewLoading[tourPackage._id] && (
                          <p className="small text-secondary" role="status">Loading reviews…</p>
                        )}
                        {reviewErrors[tourPackage._id] && (
                          <p className="small text-danger" role="alert">{reviewErrors[tourPackage._id]}</p>
                        )}
                        {reviewsByPackage[tourPackage._id] && (
                          <>
                            <p className="small fw-semibold mb-2">
                              {reviewsByPackage[tourPackage._id].summary.count
                                ? `${reviewsByPackage[tourPackage._id].summary.averageRating.toFixed(1)} / 5 · ${reviewsByPackage[tourPackage._id].summary.count} ${reviewsByPackage[tourPackage._id].summary.count === 1 ? 'review' : 'reviews'}`
                                : 'No reviews yet'}
                            </p>
                            {reviewsByPackage[tourPackage._id].data.map((review) => (
                              <div className="small border-top py-2" key={review.id}>
                                <div className="d-flex justify-content-between gap-2">
                                  <span className="fw-semibold">{review.author}</span>
                                  <span aria-label={`${review.rating} out of 5 stars`}>{review.rating} / 5</span>
                                </div>
                                <p className="text-secondary mb-0">{review.comment}</p>
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    )}
                    <a
                      className="btn btn-success w-100 mt-3"
                      href={`/bookings/new?packageId=${encodeURIComponent(tourPackage._id)}`}
                    >
                      Request booking
                    </a>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default Packages;
