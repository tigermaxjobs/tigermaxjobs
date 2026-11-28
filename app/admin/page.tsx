import { redirect } from 'next/navigation';
import Link from 'next/link';
import { currentUser } from '@/lib/supabase';
import { verifyEmployer, setJobStatus, sendApplication, addCredits } from '@/app/actions';
import ActionForm, { SearchForm } from '@/lib/interaction/action-form';
import SubmitButton from '@/lib/submit-button';

export const dynamic = 'force-dynamic';

export default async function Office({ searchParams }: { searchParams: Record<string, string> }) {
  const { sb, role } = await currentUser();
  if (role !== 'staff') redirect('/');
  const [{ data: employers }, { data: pending }, { data: ready }, { count: candidates }, { count: live }] = await Promise.all([
    sb.from('employers').select('*').order('created_at', { ascending: false }).limit(50),
    sb.from('jobs').select('id,title,employer_name,status,created_at').in('status', ['draft', 'pending_payment']).limit(50),
    sb.from('applications').select('id,score,why,stage,jobs(title,employer_name,apply_email,apply_method,apply_url,closes),candidates(full_name)').eq('stage', 'ready').order('score', { ascending: false }).limit(100),
    sb.from('candidates').select('id', { count: 'exact', head: true }),
    sb.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'live'),
  ]);
  const q = (searchParams.q || '').replace(/[%,()]/g, '').trim();
  let cvq = sb.from('candidates').select('id,full_name,email,phone,headline,location,categories,modes,has_passport,source,created_at')
    .order('created_at', { ascending: false }).limit(200);
  if (q) cvq = cvq.or(`full_name.ilike.%${q}%,headline.ilike.%${q}%,email.ilike.%${q}%`);
  const { data: bank } = await cvq;
  const { data: offshore } = await sb.from('candidates').select('id,full_name,email,phone,has_passport,offshore_registered_at')
    .not('offshore_registered_at', 'is', null).order('offshore_registered_at', { ascending: false }).limit(100);
  const { data: cvOrders } = await sb.from('payments').select('reference,plan,amount,status,paid_at,created_at,payer_name,payer_email,candidates(phone)')
    .in('plan', ['cv_starter', 'cv_revamp']).order('created_at', { ascending: false }).limit(100);
  const paidCv = (cvOrders || []).filter((o: any) => o.status === 'paid');
  return (
    <>
      {searchParams.sent && <p className="notice" data-flash="ok" role="status">Application sent.</p>}
      {searchParams.error && <p className="notice" data-flash="error" role="alert">{searchParams.error}</p>}
      <h1>Office</h1>
      <p className="muted">{candidates ?? 0} candidates · {live ?? 0} live jobs · <Link href="/admin/workshops">Workshops & event registrations ›</Link> · <Link href="/admin/assessments">Career Intelligence: orders, validation, evidence ›</Link> · <Link href="/admin/attachments">Attachment directory ›</Link></p>

      <h2 id="cv-bank">CV bank ({candidates ?? 0})</h2>
      <SearchForm className="search" action="/admin#cv-bank" style={{ marginBottom: 14 }}>
        <input name="q" placeholder="Search name, field or email" defaultValue={q} aria-label="Search candidates" />
        <SubmitButton pending="Searching…">Search</SubmitButton>
      </SearchForm>
      <div className="card" style={{ overflowX: 'auto' }}><table><thead><tr><th>Candidate</th><th>Contact</th><th>Fields</th><th>Wants</th></tr></thead><tbody>
        {(bank || []).map((c: any) => <tr key={c.id}>
          <td><b>{c.full_name}</b><div className="muted">{c.headline}{c.location ? ` · ${c.location}` : ''}</div></td>
          <td>{c.phone || <span className="muted">no phone</span>}<div className="muted">{c.email || <span className="tag gold">email missing</span>}</div></td>
          <td className="muted">{(c.categories || []).slice(0, 4).join(', ')}</td>
          <td className="muted">{(c.modes || []).join(', ')}{c.has_passport === 'yes' ? ' · passport' : ''}</td>
        </tr>)}
        {!bank?.length && <tr><td colSpan={4} className="muted">{q ? 'No candidates match.' : 'No candidates yet.'}</td></tr>}
      </tbody></table></div>

      <h2>Offshore registrations paid ({offshore?.length ?? 0})</h2>
      <div className="card"><table><thead><tr><th>Candidate</th><th>Contact</th><th>Passport</th><th>Paid</th></tr></thead><tbody>
        {(offshore || []).map((c: any) => <tr key={c.id}><td>{c.full_name}</td><td>{c.phone}<div className="muted">{c.email}</div></td>
          <td>{c.has_passport}</td><td>{new Date(c.offshore_registered_at).toLocaleDateString('en-GB')}</td></tr>)}
        {!offshore?.length && <tr><td colSpan={4} className="muted">No paid offshore registrations yet.</td></tr>}
      </tbody></table></div>

      <h2 id="cv-orders">CV writing orders paid ({paidCv.length})</h2>
      <div className="card"><table><thead><tr><th>Client</th><th>Service</th><th>Paid</th><th>Ref</th></tr></thead><tbody>
        {paidCv.map((o: any) => <tr key={o.reference}>
          <td><b>{o.payer_name || '-'}</b><div className="muted">{o.payer_email}{o.candidates?.phone ? ` · ${o.candidates.phone}` : ''}</div></td>
          <td>{o.plan === 'cv_revamp' ? 'Know yourself + CV revamp' : 'Winning CV'} · US${Number(o.amount)}</td>
          <td>{o.paid_at ? new Date(o.paid_at).toLocaleString('en-GB', { timeZone: 'Africa/Harare' }) : ''}</td>
          <td className="mono">{o.reference}</td></tr>)}
        {!paidCv.length && <tr><td colSpan={4} className="muted">No paid CV orders yet. Contact each client within one working day of payment.</td></tr>}
      </tbody></table></div>

      <h2>Applications ready to send ({ready?.length ?? 0})</h2>
      <div className="card"><table><thead><tr><th>Candidate</th><th>Job</th><th>Match</th><th></th></tr></thead><tbody>
        {(ready || []).map((a: any) => <tr key={a.id}>
          <td>{a.candidates?.full_name}</td>
          <td>{a.jobs?.title}<div className="muted">{a.jobs?.employer_name}{a.jobs?.closes ? ` · closes ${a.jobs.closes}` : ''}</div></td>
          <td>{a.score}%<div className="muted">{a.why}</div></td>
          <td>{a.jobs?.apply_email
            ? <ActionForm action={sendApplication}><input type="hidden" name="id" value={a.id} /><SubmitButton pending="Sending email…" confirm={{ title: 'Send this application now?', body: "The email goes to the employer from the candidate's Tigermax address. It cannot be unsent.", confirmLabel: 'Send email' }}>Send email</SubmitButton></ActionForm>
            : a.jobs?.apply_url ? <a href={a.jobs.apply_url} target="_blank" rel="noreferrer">Apply online</a> : <span className="muted">{a.jobs?.apply_method}</span>}</td>
        </tr>)}
      </tbody></table></div>

      <h2>Employers</h2>
      <div className="card"><table><tbody>
        {(employers || []).map((e: any) => <tr key={e.id}>
          <td><b>{e.name}</b><div className="muted">{e.reg_number} · {e.contact_name} · {e.contact_phone} · {e.contact_email}</div></td>
          <td>{e.listing_credits} credits
            <ActionForm action={addCredits} className="row"><input type="hidden" name="id" value={e.id} />
              <input name="credits" type="number" min="1" defaultValue={1} style={{ width: 70 }} /><SubmitButton pending="Adding…" confirm={{ title: 'Add listing credits?', body: 'Only do this once the offline payment has been received.', confirmLabel: 'Add credits' }} className="ghost">Add (paid offline)</SubmitButton></ActionForm></td>
          <td><ActionForm action={verifyEmployer}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="verified" value={String(!e.verified)} />
            <SubmitButton pending="Saving…" confirm={e.verified ? { title: 'Remove verification?', body: 'This employer will not be able to publish new jobs until verified again.', confirmLabel: 'Unverify', danger: true } : undefined} className={e.verified ? 'ghost' : 'gold'}>{e.verified ? 'Unverify' : 'Verify'}</SubmitButton></ActionForm></td>
        </tr>)}
      </tbody></table></div>

      <h2>Jobs waiting</h2>
      <div className="card"><table><tbody>
        {(pending || []).map((j: any) => <tr key={j.id}>
          <td><Link href={`/jobs/${j.id}`}>{j.title}</Link><div className="muted">{j.employer_name} · {j.status}</div></td>
          <td><ActionForm action={setJobStatus}><input type="hidden" name="id" value={j.id} /><input type="hidden" name="status" value="live" /><SubmitButton pending="Publishing…">Publish</SubmitButton></ActionForm></td>
        </tr>)}
      </tbody></table></div>
    </>
  );
}
