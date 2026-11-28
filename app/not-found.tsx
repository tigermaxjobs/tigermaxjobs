import Link from 'next/link';
export const metadata = { title: 'Page not found — Tigermax Jobs' };
export default function NotFound() {
  return (
    <div className="auth" style={{ maxWidth: 520 }}>
      <p className="eyebrow">Page not found</p>
      <h1 className="h-lg">We could not find that page.</h1>
      <p className="lead">The link may be old, or the job may have closed.</p>
      <div className="row"><Link className="btn gold" href="/jobs">Browse jobs</Link><Link className="btn ghost" href="/">Home page</Link></div>
    </div>
  );
}
