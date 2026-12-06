import Link from 'next/link';
import { notFound } from 'next/navigation';
import { currentUser } from '@/lib/supabase';
import { ROUTES, bySlug } from '@/lib/abroad';
import { pageMeta } from '@/lib/seo';
import { RouteCard, RouteTags, StaffLinks, SupportBox, fieldText, levelText, type Viewer } from '@/lib/abroad-ui';

export const dynamic = 'force-dynamic';

export function generateMetadata({ params }: { params: { slug: string } }) {
  const r = bySlug(params.slug);
  return r
    ? pageMeta({ title: `${r.country}: ${r.title} — Work abroad — Tigermax Jobs`, description: r.summary, path: `/abroad/${r.slug}`, index: r.status !== 'closed' })
    : { title: 'Work abroad — Tigermax Jobs' };
}

export default async function RoutePage({ params }: { params: { slug: string } }) {
  const r = bySlug(params.slug);
  if (!r) notFound();
  const { sb, user, role } = await currentUser();
  let registered = false;
  if (user && role === 'candidate') {
    const { data: c } = await sb.from('candidates').select('offshore_registered_at').eq('user_id', user.id).maybeSingle();
    registered = !!c?.offshore_registered_at;
  }
  const v: Viewer = { signedIn: !!user, staff: role === 'staff', registered };
  const others = ROUTES.filter(o => o.slug !== r.slug && o.status !== 'closed' && (o.country === r.country || o.fields.some(f => f !== 'any' && r.fields.includes(f)))).slice(0, 3);

  return (
    <div className="auth">
      <p><Link href="/abroad">‹ All work abroad routes</Link></p>
      <p className="eyebrow">{r.country}</p>
      <h1 className="h-lg" style={{ fontSize: 'clamp(30px,5vw,44px)' }}>{r.title}</h1>
      <div style={{ marginBottom: 18 }}><RouteTags r={r} /></div>
      <p className="lead">{r.summary}</p>

      {r.watch && <p className="notice" role="note"><b>{r.status === 'closed' ? 'Warning: ' : 'Know before you start: '}</b>{r.watch}</p>}

      {r.status !== 'closed' && (
        <div className="card">
          <div className="mini" style={{ marginBottom: r.needs.length ? 18 : 0 }}>
            {r.suits && <div className="ln"><span>Who it suits</span><span>{r.suits}</span></div>}
            <div className="ln"><span>Qualification</span><span>{levelText(r)}</span></div>
            <div className="ln"><span>Kind of work</span><span>{fieldText(r)}</span></div>
            <div className="ln"><span>Job offer needed first</span><span>{r.offerFirst ? 'Yes, an employer must offer you the job' : 'No'}</span></div>
            {r.only && <div className="ln"><span>Open to</span><span>{r.only}</span></div>}
            <div className="ln"><span>Last checked</span><span>{r.checked}</span></div>
          </div>
          {r.needs.length > 0 && <>
            <b>What you need</b>
            <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>{r.needs.map(n => <li key={n}>{n}</li>)}</ul>
          </>}
        </div>
      )}

      {v.staff ? <StaffLinks r={r} /> : <SupportBox r={r} v={v} />}

      {others.length > 0 && <>
        <h2 style={{ marginTop: 36 }}>Similar routes</h2>
        {others.map(o => <RouteCard key={o.slug} r={o} />)}
      </>}
    </div>
  );
}
