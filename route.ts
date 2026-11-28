import { NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase';
import { scoreAndDraft, roughFit } from '@/lib/ai';
import { loadProfile } from '@/lib/assessments/server';
import { pathways, matchSummary } from '@/lib/assessments/career';
import { sendPrepared } from '@/lib/apply';

export const maxDuration = 300;
const MAX_AI_CALLS = 120; // cost cap per run

// Runs daily (vercel.json). Closes expired jobs, matches candidates to live jobs, and auto-applies where allowed.
export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  const db = adminClient();
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Harare' });
  await db.from('jobs').update({ status: 'closed' }).eq('status', 'live').lt('closes', today);
  // Attachment directory: pick up new CVs (where people did attachment) and new adverts (who is hiring or taking students).
  const { data: attachment } = await db.rpc('refresh_attachment_orgs');

  // Without a Claude API key the site still closes expired jobs; matching then stays with the office desk.
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ today, attachment, matching: 'skipped: no ANTHROPIC_API_KEY' });

  const { data: jobs } = await db.from('jobs').select('*').eq('status', 'live');
  // Same rule as the database function candidate_is_matchable: active and open for hire
  // (open, or employed but open). "Employed, not open for hire" candidates are never matched or auto-applied.
  const { data: cands } = await db.from('candidates').select('*').eq('status', 'active')
    .in('hire_status', ['open', 'employed_open']).not('consent_at', 'is', null);
  const { data: existing } = await db.from('applications').select('job_id, candidate_id');
  const done = new Set((existing || []).map(a => a.job_id + ':' + a.candidate_id));
  const minAuto = Number(process.env.AUTO_APPLY_MIN_SCORE || 65);

  // Career Intelligence results (band level) for candidates who agreed to their use in matching. Supporting
  // information only: the matching prompt is told never to lower a CV-based score because of them.
  const { data: share } = await db.from('assessment_consents').select('user_id').eq('share_with_employers', true);
  const sharing = new Set((share || []).map(x => x.user_id));
  for (const c of cands || []) if (c.user_id && sharing.has(c.user_id)) {
    const { profile } = await loadProfile(c.user_id);
    if (Object.keys(profile.scores).length) (c as any).assessment_summary = matchSummary(profile.scores, pathways(profile));
  }

  let calls = 0, matches = 0, sent = 0;
  for (const job of jobs || []) for (const c of cands || []) {
    if (calls >= MAX_AI_CALLS) break;
    if (done.has(job.id + ':' + c.id) || !roughFit(c, job)) continue;
    calls++;
    const m = await scoreAndDraft(c, job);
    if (!m || m.score < 60) continue;
    const platform = job.apply_method === 'platform';
    // Auto-apply only for job types the candidate chose (roughFit already requires this) and the 65% threshold.
    const auto = c.auto_apply && (c.modes || []).includes(job.work_mode) && m.score >= minAuto;
    const { data: a } = await db.from('applications').insert({
      job_id: job.id, candidate_id: c.id, score: m.score, why: m.why, gaps: m.gaps, letter: m.letter,
      stage: auto && platform ? 'applied' : 'ready', sent_via: auto && platform ? 'platform' : null,
      sent_at: auto && platform ? new Date().toISOString() : null,
    }).select('id').single();
    matches++;
    // One email per job: each application is sent on its own; jobs are never bundled into one email.
    if (a && auto && !platform && job.apply_email && process.env.MAILGUN_API_KEY) { const r = await sendPrepared(a.id); if (r.ok) sent++; }
  }
  return NextResponse.json({ today, attachment, aiCalls: calls, newMatches: matches, autoSent: sent });
}
