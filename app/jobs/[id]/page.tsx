import { notFound } from 'next/navigation';
import { cache } from 'react';
import { currentUser, userClient } from '@/lib/supabase';
import { applyToJob } from '@/app/actions';
import Link from 'next/link';
import ActionForm from '@/lib/interaction/action-form';
import SubmitButton from '@/lib/submit-button';
import { MODES } from '@/lib/ui';
import { jobMeta, jobPostingLd, jobIsOpen, ldJson, PLACES } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// One database read shared by the page title and the page itself.
const getJob = cache(async (id: string) => {
  if (!UUID.test(id) && !/^j\d+$/.test(id)) return null;
  const { data } = await userClient().from('jobs').select('*').eq('id', id).maybeSingle();
  return data;
});

export async function generateMetadata({ params }: { params: { id: string } }) {
  const j = await getJob(params.id);
  return j ? jobMeta(j) : { title: 'Job not found — Tigermax Jobs', robots: { index: false, follow: true } };
}

export default async function Job({ params }: { params: { id: string } }) {
  const j = await getJob(params.id);
  if (!j) notFound();
  const { role } = await currentUser();
  const ld = jobPostingLd(j);
  const open = jobIsOpen(j);
  const more = PLACES.find(p => p.slug !== 'zimbabwe' && (
    (p.match.mode === j.work_mode && !p.match.location && !p.match.country)
    || p.match.location?.some(w => (j.location || '').toLowerCase().includes(w))
    || p.match.country?.some(w => (j.country || '').toLowerCase().includes(w))))
    || (j.work_mode === 'onsite' ? PLACES[0] : null);
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />}
      <p><Link href="/jobs">‹ All jobs</Link>{more && <> · <Link href={`/jobs/in/${more.slug}`}>{more.h1}</Link></>}</p>
      <article className="card">
        <span className="tag">{MODES[j.work_mode] || j.work_mode}</span>{j.category && <span className="tag">{j.category}</span>}
        <h1>{j.title}</h1>
        <p className="muted">{j.employer_name} · {j.location || j.country}{j.closes ? ` · closes ${j.closes}` : ''}</p>
        {!open && <p className="notice">This advert has closed. <Link href="/jobs">See the jobs that are open now.</Link></p>}
        {j.pay && <p><b>Pay:</b> {j.pay}</p>}
        {j.caution && <p className="notice">{j.caution}</p>}
        <p>{j.summary}</p>
        {!!j.requirements?.length && <><h2 style={{ fontSize: 20 }}>Requirements</h2><ul>{j.requirements.map((r: string) => <li key={r}>{r}</li>)}</ul></>}
        {!!j.documents?.length && <><h2 style={{ fontSize: 20 }}>Documents</h2><ul>{j.documents.map((r: string) => <li key={r}>{r}</li>)}</ul></>}
        {role === 'candidate' ? (
          <ActionForm action={applyToJob}><input type="hidden" name="job_id" value={j.id} /><SubmitButton pending="Submitting application…" className="gold">Apply with my Tigermax CV</SubmitButton></ActionForm>
        ) : !role ? <Link className="btn gold" href="/login?as=candidate">Sign in to apply</Link> : null}
        {j.source_url && <p className="muted">Original advert: <a href={j.source_url} target="_blank" rel="noreferrer nofollow">{new URL(j.source_url).hostname}</a></p>}
      </article>
    </>
  );
}
