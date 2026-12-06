import Link from 'next/link';
import { notFound } from 'next/navigation';
import { userClient } from '@/lib/supabase';
import { JOB_FIELDS, JobCard, type JobRow } from '@/lib/ui';
import Pager from '@/lib/pager';
import { JOBS_PER_PAGE, PLACES, JOB_FIELDS_SEO, SITE, landingOr, ldJson, pageMeta, today, type Landing } from '@/lib/seo';

type Kind = 'place' | 'field';
const base = (kind: Kind, l: Landing) => kind === 'place' ? `/jobs/in/${l.slug}` : `/jobs/field/${l.slug}`;
const find = (kind: Kind, slug: string) => (kind === 'place' ? PLACES : JOB_FIELDS_SEO).find(l => l.slug === slug);
const pageNo = (p?: string) => Math.max(1, Math.min(500, parseInt(p || '1', 10) || 1));

export function landingMeta(kind: Kind, slug: string, pageParam?: string) {
  const l = find(kind, slug);
  if (!l) return { title: 'Jobs — Tigermax Jobs', robots: { index: false, follow: true } };
  const page = pageNo(pageParam);
  return pageMeta({
    title: page > 1 ? l.title.replace(' | ', `, page ${page} | `) : l.title,
    description: l.description,
    path: page > 1 ? `${base(kind, l)}?page=${page}` : base(kind, l),
  });
}

/** A list of open jobs for one town, country or field, at its own address so it can rank in search. */
export async function LandingPage({ kind, slug, pageParam }: { kind: Kind; slug: string; pageParam?: string }) {
  const l = find(kind, slug);
  if (!l) notFound();
  const page = pageNo(pageParam);
  let q = userClient().from('jobs').select(JOB_FIELDS, { count: 'exact' }).eq('status', 'live')
    .or(`closes.is.null,closes.gte.${today()}`)
    .order('featured', { ascending: false }).order('created_at', { ascending: false })
    .range((page - 1) * JOBS_PER_PAGE, page * JOBS_PER_PAGE - 1);
  if (l.match.mode) q = q.eq('work_mode', l.match.mode);
  const or = landingOr(l, kind);
  if (or) q = q.or(or);
  const { data, count } = await q;
  const jobs = (data || []) as JobRow[];
  const total = count ?? jobs.length;
  const pages = Math.max(1, Math.ceil(total / JOBS_PER_PAGE));
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Jobs', item: `${SITE}/jobs` },
      { '@type': 'ListItem', position: 3, name: l.h1, item: `${SITE}${base(kind, l)}` },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(crumbs) }} />
      <p><Link href="/jobs">‹ All jobs</Link></p>
      <p className="eyebrow">Updated every morning</p>
      <h1 className="h-lg">{l.h1}</h1>
      <p className="lead">{l.intro} {total > 0 ? `${total} open ${total === 1 ? 'job' : 'jobs'} right now.` : ''} Upload your CV once and we match you to new ones as they come in.</p>
      <p style={{ margin: '0 0 26px' }}><Link className="btn gold" href="/signup?as=candidate">Upload my CV, free</Link></p>

      {jobs.map(j => <JobCard key={j.id} j={j} />)}
      {!jobs.length && (
        <div className="empty">
          <p style={{ fontSize: 19, color: 'var(--ink)', margin: '0 0 6px' }}>Nothing open here today.</p>
          <p style={{ margin: '0 0 18px' }}>New jobs are added every morning. Upload your CV and we will tell you when one fits.</p>
          <Link className="btn" href="/jobs">See all jobs</Link>
        </div>
      )}
      <Pager page={page} pages={pages} href={n => n > 1 ? `${base(kind, l)}?page=${n}` : base(kind, l)} />
      {l.match.mode === 'offshore' || l.match.country ? <p className="notice">Want to work abroad? <Link href="/abroad">See every work abroad route</Link>: what is open, what you need and how we support your application.</p> : null}
      <BrowseLinks />
    </>
  );
}

export function BrowseLinks() {
  return (
    <section aria-label="Browse jobs" style={{ marginTop: 36 }}>
      <h2 style={{ fontSize: 20, margin: '0 0 10px' }}>Jobs by place</h2>
      <p style={{ lineHeight: 2.2 }}>{PLACES.map(p => <Link key={p.slug} className="tag" href={`/jobs/in/${p.slug}`}>{p.h1}</Link>)}</p>
      <h2 style={{ fontSize: 20, margin: '18px 0 10px' }}>Jobs by field</h2>
      <p style={{ lineHeight: 2.2 }}>{JOB_FIELDS_SEO.map(f => <Link key={f.slug} className="tag" href={`/jobs/field/${f.slug}`}>{f.h1}</Link>)}</p>
    </section>
  );
}
