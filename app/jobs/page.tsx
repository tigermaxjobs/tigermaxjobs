import Link from 'next/link';
import { currentUser } from '@/lib/supabase';
import CareerAds from '@/lib/ads';
import { MODES, JOB_FIELDS, JobCard, type JobRow } from '@/lib/ui';
import { SearchForm } from '@/lib/interaction/action-form';
import SubmitButton from '@/lib/submit-button';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Jobs — Tigermax Jobs' };

export default async function Jobs({ searchParams }: { searchParams: { mode?: string; q?: string } }) {
  const { sb, user, role } = await currentUser();
  const term = (searchParams.q || '').replace(/[%,()]/g, '').trim();
  let q = sb.from('jobs').select(JOB_FIELDS).eq('status', 'live')
    .order('featured', { ascending: false }).order('created_at', { ascending: false }).limit(100);
  if (searchParams.mode && MODES[searchParams.mode]) q = q.eq('work_mode', searchParams.mode);
  if (term) q = q.or(`title.ilike.%${term}%,category.ilike.%${term}%,employer_name.ilike.%${term}%`);
  const { data } = await q;
  const jobs = (data || []) as JobRow[];
  const href = (mode?: string) => {
    const p = new URLSearchParams();
    if (mode) p.set('mode', mode);
    if (term) p.set('q', term);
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
    </>
  );
}
