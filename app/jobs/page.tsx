import Link from 'next/link';
import { currentUser } from '@/lib/supabase';
import CareerAds from '@/lib/ads';
import { MODES, JOB_FIELDS, JobCard, type JobRow } from '@/lib/ui';
import { SearchForm } from '@/lib/interaction/action-form';
import SubmitButton from '@/lib/submit-button';
import Pager from '@/lib/pager';
import { JOBS_PER_PAGE, pageMeta } from '@/lib/seo';
import { BrowseLinks } from '@/lib/job-landing';

export const dynamic = 'force-dynamic';

type Params = { mode?: string; q?: string; page?: string };
const pageNo = (p?: string) => Math.max(1, Math.min(500, parseInt(p || '1', 10) || 1));

export function generateMetadata({ searchParams }: { searchParams: Params }) {
  const mode = searchParams.mode && MODES[searchParams.mode] ? searchParams.mode : undefined;
  const page = pageNo(searchParams.page);
  const q = new URLSearchParams();
  if (mode) q.set('mode', mode);
  if (page > 1) q.set('page', String(page));
  const s = q.toString();
  const what = mode === 'remote' ? 'Online and remote jobs' : mode === 'offshore' ? 'Jobs abroad for Zimbabweans' : 'Jobs in Zimbabwe, online and abroad';
  return pageMeta({
    title: `${what}${page > 1 ? `, page ${page}` : ''} | Tigermax Jobs`,
    description: 'Latest job vacancies in Zimbabwe, online and abroad, updated every morning. Upload your CV once and Tigermax Jobs matches you to new jobs and prepares your applications.',
    path: s ? `/jobs?${s}` : '/jobs',
    index: !searchParams.q,   // search results stay out of Google; the lists themselves are indexed
  });
}

export default async function Jobs({ searchParams }: { searchParams: Params }) {
  const { sb, user, role } = await currentUser();
  const term = (searchParams.q || '').replace(/[%,()]/g, '').trim();
  const page = pageNo(searchParams.page);
  let q = sb.from('jobs').select(JOB_FIELDS, { count: 'exact' }).eq('status', 'live')
    .order('featured', { ascending: false }).order('created_at', { ascending: false })
    .range((page - 1) * JOBS_PER_PAGE, page * JOBS_PER_PAGE - 1);
  if (searchParams.mode && MODES[searchParams.mode]) q = q.eq('work_mode', searchParams.mode);
  if (term) q = q.or(`title.ilike.%${term}%,category.ilike.%${term}%,employer_name.ilike.%${term}%`);
  const { data, count } = await q;
  const jobs = (data || []) as JobRow[];
  const pages = Math.max(1, Math.ceil((count ?? jobs.length) / JOBS_PER_PAGE));
  const href = (mode?: string, n = 1) => {
    const p = new URLSearchParams();
    if (mode) p.set('mode', mode);
    if (term) p.set('q', term);
    if (n > 1) p.set('page', String(n));
    const s = p.toString();
    return s ? `/jobs?${s}` : '/jobs';
  };
  return (
    <>
      <p className="eyebrow">Updated every morning</p>
      <h1 className="h-lg">Find your next job.</h1>
      <p className="lead">Jobs in Zimbabwe, online and abroad. Or skip the searching: upload your CV once and we apply for you when you match.</p>

      <SearchForm className="search" action="/jobs">
        <input name="q" placeholder="Job title, field or employer" defaultValue={term} aria-label="Search jobs" />
        {searchParams.mode && <input type="hidden" name="mode" value={searchParams.mode} />}
        <SubmitButton pending="Searching…">Search</SubmitButton>
      </SearchForm>

      <div className="segmented" style={{ margin: '20px 0 26px' }}>
        <Link href={href()} className={!searchParams.mode ? 'on' : ''}>All</Link>
        {Object.entries(MODES).map(([k, v]) => <Link key={k} href={href(k)} className={searchParams.mode === k ? 'on' : ''}>{v}</Link>)}
      </div>

      {searchParams.mode === 'offshore' && <p className="notice">Looking beyond these adverts? <Link href="/abroad">See every work abroad route</Link>: what is open, what you need and how we support your application.</p>}

      {jobs.slice(0, 5).map(j => <JobCard key={j.id} j={j} />)}
      {role !== 'employer' && role !== 'staff' && <CareerAds back="/jobs" signedIn={!!user} />}
      {jobs.slice(5).map(j => <JobCard key={j.id} j={j} />)}
      {!jobs.length && (
        <div className="empty">
          <p style={{ fontSize: 19, color: 'var(--ink)', margin: '0 0 6px' }}>No jobs match yet.</p>
          <p style={{ margin: '0 0 18px' }}>New jobs are added every morning. Upload your CV and we will tell you when one fits.</p>
          <Link className="btn gold" href="/signup?as=candidate">Upload my CV, free</Link>
        </div>
      )}
      <Pager page={page} pages={pages} href={n => href(searchParams.mode && MODES[searchParams.mode] ? searchParams.mode : undefined, n)} />

      <BrowseLinks />
    </>
  );
}
