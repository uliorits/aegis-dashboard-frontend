import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="card p-6">
      <h2 className="text-2xl font-semibold text-aegis-text">Page not found</h2>
      <p className="mt-2 text-sm text-aegis-muted">The route you requested does not exist.</p>
      <Link to="/" className="btn-primary mt-4">
        Back to Overview
      </Link>
    </section>
  );
}
