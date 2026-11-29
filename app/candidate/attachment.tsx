import Link from 'next/link';
import { adminClient } from '@/lib/supabase';
import SubmitButton from '@/lib/submit-button';
import { FIELDS, MAX_SUGGESTIONS, PREFERENCES_TEST, buildSuggestions, loadPrefs, type LetterDetails } from '@/lib/attachment';
import { uploadAttachmentLetter, saveAttachmentDetails, findOrganisations, setAttachmentStatus } from './attachment-actions';
import ActionForm from '@/lib/interaction/action-form';
import FileField from '@/lib/interaction/file-field';

const STEPS: [string, string][] = [['suggested', 'Not applied'], ['applied', 'Applied'], ['response', 'Response'], ['placed', 'Placed']];

// Candidate dashboard: attachment letter → free Workplace Preferences test → organisations to apply to.
export default async function AttachmentSection({ userId, candidate, searchParams }: { userId: string; candidate: any | null; searchParams: Record<string, string> }) {
  const db = adminClient();
  const a: LetterDetails | null = candidate?.attachment ?? null;
  const load = () => candidate ? db.from('attachment_suggestions').select('id,status,reason,score,attachment_orgs(id,name,towns,apply_email,apply_url,advertised_attachment)')
    .eq('candidate_id', candidate.id).order('score', { ascending: false }).then(r => r.data || []) : Promise.resolve([] as any[]);
  const [prefs, first] = await Promise.all([loadPrefs(userId), load()]);
  const tested = prefs !== undefined;
  const editing = searchParams.edit === 'attachment', replacing = searchParams.replace === 'attachment';
  const step = !a || !a.is_letter || replacing ? 1 : !a.confirmed_at || editing ? 2 : !tested ? 3 : 4;
  // The list opens by itself the first time the student arrives with the letter confirmed and the test done.
  let all = first;
  if (step === 4 && !first.length) { await buildSuggestions(candidate, prefs!); all = await load(); }
  const list = all.filter((r: any) => r.attachment_orgs && r.status !== 'not_interested');
  const placed = list.some((r: any) => r.status === 'placed');

  return (
    <>
      <h2 id="attachment">Attachment placement</h2>
      {searchParams.letter === '1' && <p className="notice" data-flash="ok" role="status">We have read your attachment letter. Check the details below and confirm them.</p>}
      {searchParams.cv === '1' && <p className="notice" data-flash="ok" role="status">Your CV is saved on your account as well.</p>}
      {searchParams.cv === '0' && <p className="notice" data-flash="error" role="alert">Your letter is saved, but we could not save your CV. Please upload the CV again under &ldquo;My CV profile&rdquo;.</p>}
      {searchParams.letter === '0' && <p className="notice" data-flash="error" role="alert">That document does not look like an attachment letter from a school, college or university. Please upload the letter your institution gave you.</p>}
      {searchParams.details && <p className="notice" data-flash="ok" role="status">Your attachment details are saved.</p>}
      {searchParams.found && <p className="notice" data-flash={Number(searchParams.found) > 0 ? 'ok' : 'info'} role="status">{Number(searchParams.found) > 0 ? `We found ${searchParams.found} organisation${searchParams.found === '1' ? '' : 's'} for you.` : 'There are no new organisations for your field this month. We add more every day, so check again soon.'}</p>}
      {searchParams.progress && <p className="notice" data-flash="ok" role="status">Your progress is saved.</p>}

      <div className="card stack">
        <div className="row" style={{ gap: 6 }}>
          {['Letter', 'Check details', 'Free test', 'Organisations'].map((l, i) =>
            <span key={l} className={i + 1 <= step ? 'tag gold' : 'tag'} style={i + 1 <= step ? undefined : { opacity: 0.5 }}>{i + 1}. {l}</span>)}
        </div>

        {step === 1 && <>
          <p style={{ margin: 0 }}><b>Looking for attachment?</b> Upload the letter from your school, college or university. We will show you organisations you can apply to, including ones that are not advertising, and prepare an application letter for each one. This service is free.</p>
          {!candidate
            ? <p className="muted" style={{ margin: 0 }}>First save <a href="#cv">your CV profile</a> below, then come back here to upload your letter.</p>
            : <ActionForm action={uploadAttachmentLetter} className="stack">
                <label>Attachment letter from your institution (PDF, Word or a clear photo, max 5 MB)
                  <FileField name="letter" accept=".pdf,.docx,.jpg,.jpeg,.png,.webp" maxMB={5} required what="letter" />
                </label>
                <label>Your CV (optional; PDF or Word, max 5 MB){candidate.cv_path ? <span className="muted"> - a CV is already on file; upload only to replace it</span> : <span className="muted"> - organisations expect a CV with your application, so add it here if you have one</span>}
                  <FileField name="cv" accept=".pdf,.doc,.docx" maxMB={5} what="CV" />
                </label>
                <p className="muted" style={{ margin: 0 }}>Both documents are kept on this one account. If you put them in the wrong boxes we sort them for you.</p>
                <SubmitButton className="gold" label="Upload" pending="Uploading and reading your documents…" />
              </ActionForm>}
        </>}

        {step === 2 && a && <ActionForm action={saveAttachmentDetails} className="stack" name="attachment-details" warnUnsaved>
          <p style={{ margin: 0 }}>{a.read_by === 'ai' ? 'This is what we read from your letter. Correct anything that is wrong, then confirm.' : 'Please enter the details from your letter, then confirm.'}</p>
          <div className="grid2">
            <label>Institution<input name="institution" defaultValue={a.institution} required /></label>
            <label>Programme of study<input name="programme" defaultValue={a.programme} placeholder="e.g. BCom Honours in Accounting" required /></label>
            <label>Year or level<input name="level" defaultValue={a.level} placeholder="e.g. Third year" /></label>
            <label>Attachment starts<input name="start" defaultValue={a.start} placeholder="e.g. January 2027" /></label>
            <label>Length of attachment<input name="duration" defaultValue={a.duration} placeholder="e.g. 12 months" /></label>
            <label>School coordinator (name, phone or email)<input name="contact" defaultValue={a.contact} /></label>
          </div>
          <div className="stack" style={{ gap: 4 }}>
            <span>Your field (tick up to three):</span>
            <div className="row" style={{ gap: 8 }}>
              {FIELDS.map(f => <label key={f} className="row" style={{ display: 'flex', gap: 6 }}><input type="checkbox" name="fields" value={f} defaultChecked={(a.fields || []).includes(f)} style={{ width: 'auto' }} />{f}</label>)}
            </div>
          </div>
          <div className="row"><SubmitButton className="gold" label="Confirm my details" pending="Saving…" />
            <span className="muted">Wrong document? <Link href="/candidate?replace=attachment#attachment">Upload a different letter</Link></span></div>
        </ActionForm>}

        {step >= 3 && a && <p className="muted" style={{ margin: 0 }}>
          <b>{a.programme}</b>, {a.institution}{a.start ? ` · starts ${a.start}` : ''}{a.duration ? ` · ${a.duration}` : ''} · <Link href="/candidate?edit=attachment#attachment">Change my details</Link>
        </p>}

        {step === 3 && <>
          <p style={{ margin: 0 }}><b>One more step: take the free Workplace Preferences test.</b> It takes about 8 minutes and tells us the kind of workplace you work best in, so we can put the organisations that suit you first. Your list of organisations opens as soon as you finish.</p>
          <div className="row"><Link className="btn gold" href={`/assessments?start=${PREFERENCES_TEST}#${PREFERENCES_TEST}`}>Take the free test</Link><span className="muted">Free · about 8 minutes</span></div>
        </>}

        {step === 4 && <>
          {list.length === 0
            ? <p style={{ margin: 0 }}>We have no organisations for your field yet. We add more every day from new adverts and CVs, so check again soon, or tick another field under &ldquo;Change my details&rdquo;.</p>
            : <p className="muted" style={{ margin: 0 }}>Most of these organisations are not advertising. Send each one your prepared letter with your school letter and CV, then update your progress here.</p>}
          {list.map((r: any) => {
            const o = r.attachment_orgs; const at = STEPS.findIndex(x => x[0] === r.status);
            return <div key={r.id} className="ln-row">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <b>{o.name}</b>{o.towns?.length ? <span className="muted"> · {o.towns.slice(0, 3).join(', ')}</span> : null}
                  {o.advertised_attachment && <span className="tag gold" style={{ marginLeft: 8 }}>Has advertised attachment</span>}
                  <div className="muted">{r.reason}</div>
                  <div className="muted">{o.apply_email ? <>Apply by email: <b>{o.apply_email}</b></> : 'Deliver or email your application to the Human Resources office.'}</div>
                </div>
                <Link className="btn ghost sm" href={`/candidate/attachment/letter/${r.id}`}>Application letter</Link>
              </div>
              <ActionForm action={setAttachmentStatus} className="row" style={{ gap: 6, marginTop: 8 }}>
                <input type="hidden" name="id" value={r.id} />
                {STEPS.map(([v, l], i) => <SubmitButton key={v} name="status" value={v} className={i <= at ? 'gold sm' : 'ghost sm'} pending="Saving…"
                  confirm={v === 'placed' && r.status !== 'placed' ? { title: 'Mark as placed?', body: 'Congratulations. Once you are placed we stop suggesting new organisations.', confirmLabel: 'Yes, I am placed' } : undefined}>{l}</SubmitButton>)}
                <SubmitButton pending="Removing…" confirm={{ title: 'Remove this organisation?', body: 'It leaves your list to make room for another one.', confirmLabel: 'Remove', danger: true }} name="status" value="not_interested" className="ghost sm">Remove</SubmitButton>
              </ActionForm>
            </div>;
          })}
          {!placed && list.length < MAX_SUGGESTIONS && <ActionForm action={findOrganisations} className="row">
            <SubmitButton className="gold" label={list.length ? 'Find more organisations' : 'Check again'} pending="Searching for organisations…" />
            <span className="muted">Up to {MAX_SUGGESTIONS} at a time. Remove any that do not suit you to make room for others.</span>
          </ActionForm>}
          {placed && <p className="notice" style={{ margin: 0 }}>Congratulations on your placement. We have stopped suggesting new organisations.</p>}
        </>}
      </div>
    </>
  );
}
