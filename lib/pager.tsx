import Link from 'next/link';

/** Previous / next links for a paged list. `href` builds the address for a page number. */
export default function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="row" aria-label="Pages" style={{ justifyContent: 'space-between', alignItems: 'center', margin: '24px 0' }}>
      {page > 1 ? <Link className="btn ghost sm" href={href(page - 1)} rel="prev">‹ Newer jobs</Link> : <span />}
      <span className="muted">Page {page} of {pages}</span>
      {page < pages ? <Link className="btn ghost sm" href={href(page + 1)} rel="next">More jobs ›</Link> : <span />}
    </nav>
  );
}
