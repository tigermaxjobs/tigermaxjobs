import Link from 'next/link';
import { CANDIDATE_FEES } from '@/lib/plans';
import { FIELDS, LEVELS, REGIONS, STATUS, type Route } from '@/lib/abroad';
import { OFFICIAL_LINKS } from '@/lib/abroad-links';

// International Placement line (calls and WhatsApp).
export const ABROAD_WHATSAPP = '263771889508';
export const wa = (text: string) => `https://wa.me/${ABROAD_WHATSAPP}?text=${encodeURIComponent(text)}`;

export type Viewer = { signedIn: boolean; staff: boolean; registered: boolean };

export function StatusTag({ r }: { r: Route }) {
  const s = STATUS[r.status];
  return <span className={`tag ${s.cls}`}>{s.label}</span>;
}

export function RouteTags({ r }: { r: Route }) {
  return (
    <>
      <StatusTag r={r} />
      <span className="tag">{REGIONS[r.region]}</span>
      {!r.offerFirst && r.status !== 'closed' && <span className="tag gold">No job offer needed first</span>}
      {r.only && <span className="tag">{r.only} only</span>}
    </>
  );
}

export const levelText = (r: Route) => r.levels.length === 3 ? 'Any level' : r.levels.map(l => LEVELS[l]).join(', ');
export const fieldText = (r: Route) => r.fields.map(f => FIELDS[f]).join(', ');

export function RouteCard({ r }: { r: Route }) {
  return (
    <Link href={`/abroad/${r.slug}`} className="job route" style={r.status === 'closed' ? { opacity: .75 } : undefined}>
      <div className="logo">{r.country.charAt(0)}</div>
      <div>
        <h3>{r.country}: {r.title}</h3>
        <p className="muted" style={{ margin: '0 0 8px', fontSize: 15 }}>{r.summary}</p>
        <div><RouteTags r={r} /></div>
      </div>
      <span className="go">›</span>
    </Link>
  );
}

// What a visitor can do next. Everyone except staff is sent to paid admin support; nobody but staff gets a link out.
export function SupportBox({ r, v }: { r: Route; v: Viewer }) {
  const fee = CANDIDATE_FEES.offshore;
  const here = `/abroad/${r.slug}`;
  const name = `${r.country}: ${r.title}`;
  if (r.status === 'closed') return (
    <div className="card stack" role="note">
      <b>This route is closed.</b>
      <p className="muted" style={{ margin: 0, fontSize: 15 }}>We list it so that nobody pays for something that does not exist. If someone has offered you this, talk to us before you pay anything.</p>
      <div className="row"><a className="btn ghost" href={wa(`Hi Tigermax Jobs, I was offered "${name}". Is it genuine?`)}>Ask us on WhatsApp</a><Link className="btn" href="/abroad">See open routes</Link></div>
    </div>
  );
  if (r.status === 'soon') return (
    <div className="card stack">
      <b>Not open yet.</b>
      <p className="muted" style={{ margin: 0, fontSize: 15 }}>Tell us you are interested and we will contact you when applications open. Getting your CV and documents ready now puts you ahead.</p>
      <div className="row"><a className="btn gold" href={wa(`Hi Tigermax Jobs, please tell me when "${name}" opens. My name is `)}>Tell me when it opens</a><Link className="btn ghost" href="/signup?as=candidate">Upload my CV, free</Link></div>
    </div>
  );
  const pay = v.signedIn ? `/pay/offshore?back=${encodeURIComponent(here)}` : `/signup?as=candidate&next=${encodeURIComponent(`/pay/offshore?back=${here}`)}`;
  return (
    <div className="card stack" id="support">
      <span className="tag gold" style={{ alignSelf: 'flex-start' }}>Application admin support</span>
      {v.registered ? (
        <>
          <b style={{ fontSize: 20 }}>You are registered for offshore placement.</b>
          <p className="muted" style={{ margin: 0, fontSize: 15 }}>Tell your account manager you want to follow this route and they will take you through each step.</p>
          <div className="row"><a className="btn gold" href={wa(`Hi Tigermax Jobs, I am registered for offshore placement and I want to follow this route: ${name}`)}>Message my account manager</a></div>
        </>
      ) : (
        <>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <b style={{ fontSize: 20, flex: 1, minWidth: 200 }}>Let Tigermax Jobs handle the paperwork with you.</b>
            <span style={{ fontSize: 30, fontWeight: 800 }}>US${fee.amount}</span>
          </div>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: 15 }}>
            <li>An assigned account manager, step by step</li>
            <li>Your CV and cover letter in the format this country expects</li>
            <li>Applications prepared and tracked with you</li>
            <li>Interview coaching and a free 24/7 interview facility</li>
          </ul>
          <div className="row">
            <Link className="btn gold" href={pay}>Get admin support</Link>
            <a className="btn ghost" href={wa(`Hi Tigermax Jobs, I have a question about this route: ${name}`)}>Ask a question first</a>
          </div>
          <p className="muted" style={{ margin: 0 }}>The fee is for admin support and is non-refundable. It is not payment for a job or a visa, and it does not guarantee either. Agency, visa and travel costs may apply separately.</p>
        </>
      )}
    </div>
  );
}

// Staff-only block. Callers must check the viewer's role before rendering this.
export function StaffLinks({ r, compact }: { r: Route; compact?: boolean }) {
  const links = OFFICIAL_LINKS[r.slug] || [];
  if (compact) return (
    <p className="muted staff-only" style={{ margin: '-8px 0 16px', padding: '0 6px' }}>
      Staff only · checked {r.checked} · {links.length ? links.map((l, i) => <span key={l.url}>{i > 0 && ' · '}<a href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></span>) : 'no link saved yet'}
    </p>
  );
  return (
    <div className="card stack staff-only">
      <span className="tag" style={{ alignSelf: 'flex-start' }}>Staff only · not shown to the public</span>
      <b>Official pages and sources</b>
      {links.length ? links.map(l => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>)
        : <span className="muted">No link saved yet. Add one in lib/abroad-links.ts.</span>}
      <span className="muted">Last checked {r.checked}. Recheck monthly before advising a client.</span>
    </div>
  );
}
