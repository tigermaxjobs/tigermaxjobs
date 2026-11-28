// Loading placeholders shown the instant a page is requested, until the real content arrives.
// They only mark where content will appear; they never show made-up numbers or text.
const Line = ({ w = '100%', h = 16 }: { w?: string | number; h?: number }) => <span className="sk" style={{ width: w, height: h }} />;

export function Skeleton({ label = 'Loading page', children }: { label?: string; children: React.ReactNode }) {
  return <div className="skeleton" role="status" aria-busy="true" aria-live="polite"><span className="sr-only">{label}…</span>{children}</div>;
}
export const SkTitle = () => <><Line w={120} h={14} /><Line w="min(520px, 80%)" h={40} /><Line w="min(640px, 95%)" h={18} /></>;
export const SkCard = ({ lines = 3 }: { lines?: number }) => (
  <div className="card stack" aria-hidden>{Array.from({ length: lines }, (_, i) => <Line key={i} w={i === 0 ? '55%' : i % 2 ? '90%' : '75%'} />)}</div>
);
export const SkRows = ({ rows = 6 }: { rows?: number }) => (
  <div aria-hidden>{Array.from({ length: rows }, (_, i) => (
    <div key={i} className="job sk-job"><span className="sk" style={{ width: 44, height: 44, borderRadius: 12 }} /><div className="stack" style={{ gap: 8, flex: 1 }}><Line w="50%" h={18} /><Line w="70%" h={14} /></div></div>
  ))}</div>
);
export const SkForm = ({ fields = 4 }: { fields?: number }) => (
  <div className="card stack" aria-hidden>{Array.from({ length: fields }, (_, i) => <div key={i} className="stack" style={{ gap: 6 }}><Line w={140} h={13} /><Line h={44} /></div>)}<Line w={160} h={44} /></div>
);
