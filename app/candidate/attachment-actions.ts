'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { currentUser, adminClient } from '@/lib/supabase';
import { done, fail as failTo, dbError, cameFrom } from '@/lib/flash';
import { storeLetter, buildSuggestions, loadPrefs, FIELDS, type LetterDetails } from '@/lib/attachment';

const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const back = (q: string) => redirect(`/candidate?${q}#attachment`);
const fail = (msg: string) => back('error=' + encodeURIComponent(msg));

async function me() {
  const { user } = await currentUser();
  if (!user) redirect('/login?as=candidate&next=' + encodeURIComponent('/candidate#attachment'));
  const { data: c } = await adminClient().from('candidates').select('id,user_id,full_name,location,attachment,attachment_letter_path').eq('user_id', user.id).maybeSingle();
  return { user, c };
}

export async function uploadAttachmentLetter(f: FormData) {
  const { user, c } = await me();
  if (!c) fail('Save your CV profile first (name and job types), then upload your attachment letter.');
  const file = f.get('letter') as File | null;
  if (!file || file.size === 0) fail('Choose your attachment letter first.');
  if (file!.size > 5 * 1024 * 1024) fail('The letter must be under 5 MB.');
  if (!/\.(pdf|docx|jpe?g|png|webp)$/i.test(file!.name)) fail('Upload the letter as a PDF, Word (.docx) file or a clear photo (JPG or PNG).');
  const r = await storeLetter(user.id, c!.id, file!);
  if (r.error) fail(r.error);
  revalidatePath('/candidate');
  back(r.details?.is_letter ? 'letter=1' : 'letter=0');
}

// The student checks the details read from the letter, corrects them and confirms.
export async function saveAttachmentDetails(f: FormData) {
  const { c } = await me();
  const a = c?.attachment as LetterDetails | null;
  if (!c || !a?.is_letter) fail('Upload your attachment letter first.');
  const programme = s(f, 'programme'), institution = s(f, 'institution');
  if (!programme || !institution) fail('Please enter your institution and your programme of study.');
  const fields = f.getAll('fields').map(String).filter(x => (FIELDS as readonly string[]).includes(x)).slice(0, 3);
  const details: LetterDetails = { ...a!, institution, programme, level: s(f, 'level'), start: s(f, 'start'), duration: s(f, 'duration'),
    contact: s(f, 'contact'), fields, confirmed_at: new Date().toISOString() };
  const { error } = await adminClient().from('candidates').update({ attachment: details }).eq('id', c!.id);
  if (error) fail(error.message);
  revalidatePath('/candidate');
  back('details=1');
}

// Finds organisations for the student. Only available once the free Workplace Preferences test is done.
export async function findOrganisations() {
  const { user, c } = await me();
  if (!c || !(c.attachment as LetterDetails | null)?.confirmed_at) fail('Confirm the details of your attachment letter first.');
  const prefs = await loadPrefs(user.id);
  if (prefs === undefined) fail('Take the free Workplace Preferences test first.');
  const r = await buildSuggestions(c as any, prefs!);
  revalidatePath('/candidate');
  back(r.added ? `found=${r.added}` : r.fields.length ? 'found=0' : 'error=' + encodeURIComponent('We could not place your programme in a field. Tick up to three fields under "Change my details" and try again.'));
}

const STATUSES = ['suggested', 'applied', 'response', 'placed', 'not_interested'];
export async function setAttachmentStatus(f: FormData) {
  const { c } = await me();
  const status = s(f, 'status');
  if (!c || !STATUSES.includes(status)) fail('Please choose a status.');
  const { data: changed, error } = await adminClient().from('attachment_suggestions').update({ status, updated_at: new Date().toISOString() }).eq('id', s(f, 'id')).eq('candidate_id', c!.id).select('id');
  if (error || !changed?.length) fail(dbError('save your progress'));
  revalidatePath('/candidate');
  back('progress=1');
}

// ---------- Office ----------
async function staff() {
  const { role } = await currentUser();
  if (role !== 'staff') redirect('/');
  return adminClient();
}

export async function refreshDirectory() {
  const db = await staff();
  const { error } = await db.rpc('refresh_attachment_orgs');
  redirect('/admin/attachments?' + (error ? 'error=' + encodeURIComponent(error.message) : 'refreshed=1'));
}

export async function setDoNotSuggest(f: FormData) {
  const db = await staff();
  const off = s(f, 'value') === 'true';
  const { data: changed, error } = await db.from('attachment_orgs').update({ do_not_suggest: off, updated_at: new Date().toISOString() }).eq('id', s(f, 'id')).select('id');
  if (error || !changed?.length) failTo(cameFrom('/admin/attachments'), dbError('change that organisation'));
  revalidatePath('/admin/attachments');
  done(cameFrom('/admin/attachments') + '#orgs', off ? 'This organisation will no longer be suggested to students.' : 'This organisation can be suggested again.');
}

// Staff add an organisation they know takes attachment students (optional: the directory fills itself without this).
export async function addOrganisation(f: FormData) {
  const db = await staff();
  const name = s(f, 'name');
  const fields = f.getAll('fields').map(String).filter(x => (FIELDS as readonly string[]).includes(x));
  if (!name || !fields.length) redirect('/admin/attachments?error=' + encodeURIComponent('Enter the organisation name and tick at least one field.'));
  const { data: key } = await db.rpc('attachment_org_key', { n: name });
  const towns = s(f, 'town') ? [s(f, 'town')] : [];
  const { data: old } = await db.from('attachment_orgs').select('id,sources,web_fields,web_towns').eq('name_key', key as string).maybeSingle();
  const row = { web_fields: Array.from(new Set([...(old?.web_fields || []), ...fields])), web_towns: Array.from(new Set([...(old?.web_towns || []), ...towns])),
    sources: Array.from(new Set([...(old?.sources || []), 'staff'])), apply_email: s(f, 'email') || undefined, updated_at: new Date().toISOString() };
  const res = old ? await db.from('attachment_orgs').update(row).eq('id', old.id)
    : await db.from('attachment_orgs').insert({ ...row, name, name_key: key as string, fields, towns });
  if (res.error) redirect('/admin/attachments?error=' + encodeURIComponent(res.error.message));
  await db.rpc('refresh_attachment_orgs');
  redirect('/admin/attachments?added=1');
}
