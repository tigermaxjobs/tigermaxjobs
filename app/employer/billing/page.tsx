import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/supabase';
import { startPayment } from '@/app/actions';
import { PLANS } from '@/lib/plans';
import ActionForm from '@/lib/interaction/action-form';
import SubmitButton from '@/lib/submit-button';

export const dynamic = 'force-dynamic';

export default async function Billing({ searchParams }: { searchParams: Record<string, string> }) {
  const { sb, user } = await currentUser();
  if (!user) redirect('/login?as=employer');
  const { data: e } = await sb.from('employers').select('id').eq('owner_id', user.id).maybeSingle();
  const { data: pays } = e ? await sb.from('payments').select('*').eq('employer_id', e.id).order('created_at', { ascending: false }) : { data: [] as any[] };
  return (
    <>
      {searchParams.need && <p className="notice" data-flash="info" role="status">Your job is saved as a draft. Buy a listing to publish it.</p>}
      {searchParams.done && <p className="notice" data-flash="info" role="status">Thank you. Your listing credit is added as soon as Paynow confirms the payment.</p>}
      {searchParams.error && <p className="notice" data-flash="error" role="alert">{searchParams.error}</p>}
      <h1>Listings and recruitment services</h1>
      <div className="grid2">
        {Object.entries(PLANS).map(([k, p]) => (
          <ActionForm key={k} action={startPayment} className="card stack">
            <input type="hidden" name="plan" value={k} />
            <h3 style={{ margin: 0 }}>{p.name}</h3>
            <div style={{ fontSize: 26, fontWeight: 700 }}>US${p.amount}</div>
            <SubmitButton pending="Processing payment…" className="gold">Pay with Paynow</SubmitButton>
            <span className="muted">EcoCash, Visa/Mastercard. Payments are processed by Paynow through our payments partner, Caselink Zimbabwe.</span>
          </ActionForm>
        ))}
      </div>
      <h2>Payment history</h2>
      <div className="card"><table><tbody>
        {(pays || []).map((p: any) => <tr key={p.id}><td>{p.reference}</td><td>{p.plan}</td><td>US${p.amount}</td><td>{p.status}</td></tr>)}
        {!pays?.length && <tr><td className="muted">No payments yet.</td></tr>}
      </tbody></table></div>
    </>
  );
}
