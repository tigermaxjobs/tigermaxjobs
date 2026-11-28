import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { adminClient, currentUser } from '@/lib/supabase';
import PrintButton from '@/lib/print-button';
import { attachmentLetter, type LetterDetails, type Org } from '@/lib/attachment';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Attachment application letter — Tigermax Jobs', robots: { index: false } };

// The prepared application letter for one suggested organisation. Free: the student prints it or saves it as a PDF.
export default async function Letter({ params }: { params: { id: string } }) {
  const { user, role } = await currentUser();
  if (!user) redirect(`/login?as=candidate&next=/candidate/attachment/letter/${params.id}`);
  const db = adminClient();
  const { data: sug } = await db.from('attachment_suggestions').select('id,candidate_id,attachment_orgs(*)').eq('id', params.id).maybeSingle();
  if (!sug?.attachment_orgs) notFound();
  const { data: c } = await db.from('candidates').select('id,user_id,full_name,email,phone,location,attachment').eq('id', sug.candidate_id).maybeSingle();
  if (!c || (c.user_id !== user.id && role !== 'staff')) notFound();
  const a = c.attachment as LetterDetails | null;
  if (!a?.confirmed_at) redirect('/candidate#attachment');
  const o = sug.attachment_orgs as unknown as Org;
  const l = attachmentLetter(c, a, o);

  return (
    <>
      <div className="noprint">
        <p className="eyebrow"><Link href="/candidate#attachment" className="link-arrow" style={{ color: 'inherit' }}>Attachment placement</Link></p>
        <h1 className="h-lg">Application letter: {o.name}</h1>
        <div className="card stack">
          <p style={{ margin: 0 }}><b>How to apply.</b> {o.apply_email ? <>Email this letter to <b>{o.apply_email}</b></> : <>Deliver or email this letter to the Human Resources office of {o.name}</>}, together with your attachment letter from {a.institution || 'your institution'} and your CV. Then mark it as &ldquo;Applied&rdquo; on your dashboard.</p>
          {!o.advertised_attachment && <p className="muted" style={{ margin: 0 }}>This organisation has not advertised attachment places, so the letter asks to be considered. Read it through and change anything that does not sound like you before sending.</p>}
          <div className="row"><PrintButton label="Print or save as PDF" /><Link className="btn ghost" href="/candidate#attachment">Back to my organisations</Link></div>
        </div>
      </div>
      <div className="card" style={{ maxWidth: 760, margin: '0 auto', padding: 40, lineHeight: 1.6 }}>
        <p style={{ marginTop: 0 }}>{c.full_name}<br />{c.location ? <>{c.location}<br /></> : null}{c.phone ? <>{c.phone}<br /></> : null}{c.email}</p>
        <p>{l.date}</p>
        <p>{l.to.map((x, i) => <span key={i}>{x}<br /></span>)}</p>
        <p>{l.salutation}</p>
        <p><b>{l.subject}</b></p>
        {l.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        <p>{l.closing}</p>
        <p style={{ marginTop: 36, marginBottom: 0 }}>{l.name}</p>
      </div>
    </>
  );
}
