import { redirect } from 'next/navigation';
import Link from 'next/link';
import { currentUser, adminClient } from '@/lib/supabase';
import SubmitButton from '@/lib/submit-button';
import { FIELDS, ORG_MONTHLY_LIMIT } from '@/lib/attachment';
import { refreshDirectory, setDoNotSuggest, addOrganisation, staffFindOrganisations } from '@/app/candidate/attachment-actions';
import ActionForm, { SearchForm } from '@/lib/interaction/action-form';

export const dynamic = 'force-dynamic';

const SOURCE: Record<string, string> = { past_students: 'Past students', hiring: 'Hiring', advertised: 'Advertised attachment', web: 'Internet', staff: 'Added by staff' };

// Office: the attachment directory (built automatically) and the students using it.
export default async function Attachments({ searchParams }: { searchParams: Record<string, string> }) {
  const { role } = await currentUser();
  if (role !== 'staff') redirect('/');
  const db = adminClient();
  const q = (searchParams.q || '').replace(/[%,()]/g, '').trim();
  const field = (FIELDS as readonly string[]).includes(searchParams.field) ? searchParams.field : '';
  let oq = db.from('attachment_orgs').select('id,name,fields,towns,sources,past_students,hiring_jobs,advertised_attachment,apply_email,source_url,do_not_suggest')
    .order('advertised_attachment', { ascending: false }).order('past_students', { ascending: false }).order('name').limit(300);
  if (q) oq = oq.ilike('name', `%${q}%`);
  if (field) oq = oq.contains('fields', [field]);
  const count = (f: (x: any) => any) => f(db.from('attachment_orgs').select('id', { count: 'exact', head: true })).then((r: any) => r.count ?? 0);
  const [{ data: orgs, error }, total, past, hiring, adv, web, { data: students }, { data: sugg }] = await Promise.all([
    oq, count(x => x), count(x => x.gt('past_students', 0)), count(x => x.gt('hiring_jobs', 0)), count(x => x.eq('advertised_attachment', true)), count(x => x.contains('sources', ['web'])),
    db.from('candidates').select('id,user_id,desk_id,cv_path,full_name,email,phone,location,attachment').not('attachment', 'is', null).order('updated_at', { ascending: false }).limit(200),
    db.from('attachment_suggestions').select('candidate_id,status').limit(20000),
  ]);
  // One student's organisations, opened from the table (used for students whose documents came through the office).
  const studentId = /^[0-9a-f-]{36}$/i.test(searchParams.student || '') ? searchParams.student : '';
  const { data: theirs } = studentId ? await db.from('attachment_suggestions').select('id,status,reason,score,attachment_orgs(name,towns,apply_email)')
    .eq('candidate_id', studentId).neq('status', 'not_interested').order('score', { ascending: false }) : { data: null };
  const student = studentId ? (students || []).find((x: any) => x.id === studentId) : null;
  const by: Record<string, Record<string, number>> = {};
  for (const s of sugg || []) { (by[s.candidate_id] ||= {})[s.status] = ((by[s.candidate_id] ||= {})[s.status] || 0) + 1; }

  return (
    <>
      <p className="eyebrow"><Link href="/admin" className="link-arrow" style={{ color: 'inherit' }}>Office</Link></p>
      <h1>Attachment directory</h1>
      {searchParams.refreshed && <p className="notice" data-flash="ok" role="status">Directory refreshed from the CV bank and the job board.</p>}
      {searchParams.added && <p className="notice" data-flash="ok" role="status">Organisation added.</p>}
      {searchParams.error && <p className="notice" data-flash="error" role="alert">{searchParams.error}</p>}
      {error && <p className="notice">The attachment tables are not in the database yet. Run supabase/migrations/20261127_attachment_match.sql in Supabase &gt; SQL Editor.</p>}
      <p className="muted">{total} organisations · {past} where past students did attachment · {hiring} from job adverts · {adv} have advertised attachment places · {web} found on the internet. Each organisation is shown to at most {ORG_MONTHLY_LIMIT} students a month.</p>
      <ActionForm action={refreshDirectory} className="row" style={{ marginBottom: 18 }}>
        <SubmitButton className="gold" label="Refresh directory now" pending="Refreshing…" />
        <span className="muted">Runs by itself every day. It reads new CVs and new adverts; nothing needs to be typed in.</span>
      </ActionForm>

      <h2>Students looking for attachment ({(students || []).length})</h2>
      <div className="card" style={{ overflowX: 'auto' }}><table><thead><tr><th>Student</th><th>Programme</th><th>Documents</th><th>Organisations</th></tr></thead><tbody>
        {(students || []).map((c: any) => { const a = c.attachment || {}; const n = by[c.id] || {};
          return <tr key={c.id}>
            <td><b>{c.full_name}</b><div className="muted">{c.email}{c.phone ? ` · ${c.phone}` : ''}{c.location ? ` · ${c.location}` : ''}</div></td>
            <td>{a.programme || '-'}<div className="muted">{a.institution}{a.start ? ` · starts ${a.start}` : ''}</div></td>
            <td>{!a.is_letter ? <span className="tag">Not a letter</span> : a.confirmed_at ? <span className="tag free">Letter confirmed</span> : <span className="tag gold">Letter to confirm</span>}
              {' '}{c.cv_path || c.desk_id ? <span className="tag free">CV</span> : <span className="tag">No CV yet</span>}
              <div className="muted">{c.user_id ? 'Website account' : 'Through the office'}</div></td>
            <td>{Object.values(n).reduce((x, y) => x + y, 0) || '-'}<div className="muted">{n.applied ? `${n.applied} applied ` : ''}{n.response ? `· ${n.response} response ` : ''}{n.placed ? '· placed' : ''}</div>
              {Object.keys(n).length > 0 && <Link href={`/admin/attachments?student=${c.id}#student`}>View organisations and letters</Link>}
              {!c.user_id && a.is_letter && !n.placed && <ActionForm action={staffFindOrganisations}><input type="hidden" name="id" value={c.id} />
                <SubmitButton pending="Searching…" className="ghost sm">{Object.keys(n).length ? 'Find more' : 'Find organisations'}</SubmitButton></ActionForm>}</td>
          </tr>; })}
        {!(students || []).length && <tr><td colSpan={4} className="muted">No student has uploaded an attachment letter yet.</td></tr>}
      </tbody></table></div>

      {student && <>
        <h2 id="student">Organisations for {student.full_name}</h2>
        <div className="card" style={{ overflowX: 'auto' }}><table><thead><tr><th>Organisation</th><th>Why</th><th>Progress</th><th></th></tr></thead><tbody>
          {(theirs || []).filter((r: any) => r.attachment_orgs).map((r: any) => <tr key={r.id}>
            <td><b>{r.attachment_orgs.name}</b><div className="muted">{(r.attachment_orgs.towns || []).slice(0, 3).join(', ')}{r.attachment_orgs.apply_email ? ` · ${r.attachment_orgs.apply_email}` : ''}</div></td>
            <td className="muted">{r.reason}</td><td>{r.status === 'suggested' ? 'Not applied' : r.status}</td>
            <td><Link className="btn ghost sm" href={`/candidate/attachment/letter/${r.id}`}>Application letter</Link></td>
          </tr>)}
          {!(theirs || []).length && <tr><td colSpan={4} className="muted">No organisations yet for this student.</td></tr>}
        </tbody></table>
        <p className="muted" style={{ marginBottom: 0 }}>Open each letter, save it as a PDF and send it to the student with their CV and school letter.</p></div>
      </>}

      <h2 id="orgs">Organisations</h2>
      <SearchForm className="search" action="/admin/attachments#orgs" style={{ marginBottom: 14 }}>
        <input name="q" placeholder="Search organisation" defaultValue={q} aria-label="Search organisations" />
        <select name="field" defaultValue={field} aria-label="Field"><option value="">All fields</option>{FIELDS.map(f => <option key={f}>{f}</option>)}</select>
        <SubmitButton pending="Searching…">Search</SubmitButton>
      </SearchForm>
      <div className="card" style={{ overflowX: 'auto' }}><table><thead><tr><th>Organisation</th><th>Fields</th><th>Why it is listed</th><th></th></tr></thead><tbody>
        {(orgs || []).map((o: any) => <tr key={o.id} style={o.do_not_suggest ? { opacity: 0.5 } : undefined}>
          <td><b>{o.name}</b><div className="muted">{(o.towns || []).join(', ')}{o.apply_email ? ` · ${o.apply_email}` : ''}</div></td>
          <td className="muted">{(o.fields || []).join(', ')}</td>
          <td>{(o.sources || []).map((s: string) => <span key={s} className={s === 'advertised' || s === 'web' ? 'tag gold' : 'tag'}>{SOURCE[s] || s}</span>)}
            <div className="muted">{o.past_students ? `${o.past_students} past student${o.past_students > 1 ? 's' : ''} ` : ''}{o.hiring_jobs ? `· ${o.hiring_jobs} advert${o.hiring_jobs > 1 ? 's' : ''} ` : ''}{o.source_url ? <a href={o.source_url} target="_blank" rel="noreferrer">· source</a> : null}</div></td>
          <td><ActionForm action={setDoNotSuggest}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="value" value={String(!o.do_not_suggest)} />
            <SubmitButton pending="Saving…" className="ghost sm">{o.do_not_suggest ? 'Suggest again' : 'Do not suggest'}</SubmitButton></ActionForm></td>
        </tr>)}
        {!(orgs || []).length && <tr><td colSpan={4} className="muted">No organisations found.</td></tr>}
      </tbody></table>
      <p className="muted" style={{ marginBottom: 0 }}>Showing up to 300. Use &ldquo;Do not suggest&rdquo; when an organisation asks not to be approached.</p></div>

      <h2>Add an organisation (optional)</h2>
      <ActionForm action={addOrganisation} className="card stack" name="add-org" warnUnsaved resetOnSuccess>
        <div className="grid2">
          <label>Organisation name<input name="name" required /></label>
          <label>Town<input name="town" placeholder="e.g. Harare" /></label>
          <label>Email for applications (optional)<input name="email" type="email" /></label>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {FIELDS.map(f => <label key={f} className="row" style={{ display: 'flex', gap: 6 }}><input type="checkbox" name="fields" value={f} style={{ width: 'auto' }} />{f}</label>)}
        </div>
        <SubmitButton className="gold" label="Add organisation" pending="Adding…" />
      </ActionForm>
    </>
  );
}
