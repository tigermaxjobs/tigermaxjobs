import Link from 'next/link';
import { currentUser } from '@/lib/supabase';
import { CANDIDATE_FEES } from '@/lib/plans';
import { FIELDS, LEVELS, REGIONS, ROUTES, filterRoutes, type Route } from '@/lib/abroad';
import { RouteCard, StaffLinks, wa } from '@/lib/abroad-ui';
import { SearchForm } from '@/lib/interaction/action-form';
import SubmitButton from '@/lib/submit-button';
import { pageMeta } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta({
  title: 'Work abroad — Tigermax Jobs',
  description: 'Legal routes to work outside your country, for African nationals: Europe, New Zealand, Australia, Canada and more. See what is open, what you need, and get application admin support from Tigermax Jobs.',
  path: '/abroad',
});

type Params = { region?: string; level?: string; field?: string; offer?: string; q?: string; status?: string };

export default async function Abroad({ searchParams }: { searchParams: Params }) {
  const { role } = await currentUser();
  const staff = role === 'staff';
  const p: Params = {
    region: searchParams.region && searchParams.region in REGIONS ? searchParams.region : undefined,
    level: searchParams.level && searchParams.level in LEVELS ? searchParams.level : undefined,
    field: searchParams.field && searchParams.field in FIELDS ? searchParams.field : undefined,
    offer: searchParams.offer === 'no' ? 'no' : undefined,
    q: (searchParams.q || '').slice(0, 60),
  };
  const filtered = !!(p.region || p.level || p.field || p.offer || p.q);
  const found = filterRoutes(p);
  const open = found.filter(r => r.status === 'open' || r.status === 'limited');
  const soon = found.filter(r => r.status === 'soon');
  const closed = found.filter(r => r.status === 'closed');
  const regionHref = (k?: string) => {
    const q = new URLSearchParams();
    if (k) q.set('region', k);
    for (const key of ['level', 'field', 'offer', 'q'] as const) if (p[key]) q.set(key, p[key]!);
    const s = q.toString();
    return s ? `/abroad?${s}` : '/abroad';
  };
  const countries = new Set(ROUTES.filter(r => r.status !== 'closed').map(r => r.country)).size;
  const fee = CANDIDATE_FEES.offshore.amount;

  return (
    <>
      <p className="eyebrow">Work abroad</p>
      <h1 className="h-lg">Take your skills to the world. Legally.</h1>
      <p className="lead">{ROUTES.length} work routes across {countries} destinations that African nationals can use, checked against government sources. See what is open, what you need, and let us handle the application admin with you.</p>

      {staff && <p className="notice">Staff view: each route shows its official links and the date it was last checked. Visitors and candidates never see the links; they are sent to admin support.</p>}

      <SearchForm action="/abroad" className="card stack finder">
        <b>Find my route</b>
        <div className="grid3">
          <label>My highest qualification
            <select name="level" defaultValue={p.level || ''}>
              <option value="">Any</option>
              {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>My kind of work
            <select name="field" defaultValue={p.field || ''}>
              <option value="">Any</option>
              {Object.entries(FIELDS).filter(([k]) => k !== 'any').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Country or keyword
            <input name="q" defaultValue={p.q} placeholder="e.g. Ireland, nurse, driver" />
          </label>
        </div>
        {p.region && <input type="hidden" name="region" value={p.region} />}
        <label className="row" style={{ display: 'flex', flexWrap: 'nowrap' }}>
          <input type="checkbox" name="offer" value="no" defaultChecked={p.offer === 'no'} />
          <span>Only routes I can start without a job offer</span>
        </label>
        <div className="row">
          <SubmitButton pending="Searching…">Show my routes</SubmitButton>
          {filtered && <Link href="/abroad">Clear</Link>}
        </div>
      </SearchForm>

      <div className="segmented" style={{ margin: '6px 0 22px', flexWrap: 'wrap' }}>
        <Link href={regionHref()} className={!p.region ? 'on' : ''}>All</Link>
        {Object.entries(REGIONS).map(([k, v]) => <Link key={k} href={regionHref(k)} className={p.region === k ? 'on' : ''}>{v}</Link>)}
      </div>

      <h2>Open now <span className="muted">· {open.length}</span></h2>
      {open.map(r => <Item key={r.slug} r={r} staff={staff} />)}
      {!open.length && (
        <div className="empty">
          <p style={{ fontSize: 19, color: 'var(--ink)', margin: '0 0 6px' }}>No open route matches that yet.</p>
          <p style={{ margin: '0 0 18px' }}>Widen your search, or tell us what you do and where you want to go.</p>
          <a className="btn gold" href={wa('Hi Tigermax Jobs, I want to work abroad. My job is ')}>Ask on WhatsApp</a>
        </div>
      )}

      {soon.length > 0 && <>
        <h2 style={{ marginTop: 40 }}>Coming soon</h2>
        <p className="muted" style={{ fontSize: 15 }}>Not open yet. Register your interest so you are first in line.</p>
        {soon.map(r => <Item key={r.slug} r={r} staff={staff} />)}
      </>}

      {closed.length > 0 && <>
        <h2 style={{ marginTop: 40 }}>Closed: do not pay anyone for these</h2>
        <p className="muted" style={{ fontSize: 15 }}>These routes are shut or restricted. People still sell them. If you are offered one, talk to us first.</p>
        {closed.map(r => <Item key={r.slug} r={r} staff={staff} />)}
      </>}

      <section className="card stack" style={{ marginTop: 40 }}>
        <h2 style={{ margin: 0 }}>How Tigermax Jobs helps</h2>
        <div className="grid3">
          <div className="step"><div className="num">STEP 1</div><h3>Choose a route</h3><p>Use the finder to see which routes fit your qualification and work.</p></div>
          <div className="step"><div className="num">STEP 2</div><h3>Register for admin support</h3><p>US${fee}, paid once with EcoCash or card. You get an assigned account manager.</p></div>
          <div className="step"><div className="num">STEP 3</div><h3>Apply with us beside you</h3><p>We prepare your CV for that country, prepare and track applications, and coach you for interviews.</p></div>
        </div>
        <div className="row">
          <Link className="btn gold" href="/pay/offshore?back=%2Fabroad">Register for admin support</Link>
          <a className="btn ghost" href={wa('Hi Tigermax Jobs, I want to work abroad. Please tell me more about admin support.')}>WhatsApp International Placement</a>
        </div>
      </section>

      <section style={{ marginTop: 32 }}>
        <h2>Protect yourself</h2>
        <details><summary>Is Tigermax Jobs offering me a job or a visa?</summary><p>No. Tigermax Jobs gives application admin support. The US${fee} fee is for that support and is non-refundable. It is not payment for a job or a visa and does not guarantee either. The employer decides who is hired and the country’s government decides who gets a visa.</p></details>
        <details><summary>Should I pay someone for the job itself?</summary><p>No genuine employer, cruise line or UK seasonal scheme operator charges you for the job. Agency, visa, medical and travel costs can be real, but always ask for them in writing and check who you are paying.</p></details>
        <details><summary>How do I check that an offer is genuine?</summary><p>Check the company with the government of that country, read your contract before you travel, keep your own passport, and tell family where you are going and who is employing you. You are responsible for verifying the company and protecting yourself from human trafficking. If anything feels wrong, stop and ask us.</p></details>
        <details><summary>How current is this information?</summary><p>Each route shows the date we last checked it. Immigration rules change often, so your account manager confirms the current rules before you apply.</p></details>
      </section>
    </>
  );
}

function Item({ r, staff }: { r: Route; staff: boolean }) {
  return (
    <>
      <RouteCard r={r} />
      {staff && <StaffLinks r={r} compact />}
    </>
  );
}
