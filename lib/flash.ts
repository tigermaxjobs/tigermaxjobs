import { redirect } from 'next/navigation';
import { headers } from 'next/headers';

// Server-side helpers for telling the person what happened after a server action.
// The message travels in the address (?ok= or ?error=) and the site shows it as a toast, announces it to
// screen readers and removes it from the address. Call these only after the database has confirmed the change.
const withParam = (path: string, key: string, msg: string) => {
  const [rest, hash] = path.split('#');
  const [base, query] = rest.split('?');
  const q = new URLSearchParams(query || '');
  q.delete('ok'); q.delete('error');
  q.set(key, msg);
  return `${base}?${q.toString()}${hash ? `#${hash}` : ''}`;
};

/** Finish an action successfully: go to `path` and show `msg` as a success message. */
export const done = (path: string, msg: string): never => redirect(withParam(path, 'ok', msg));
/** Finish an action with a problem: go to `path` and show `msg` as an error. Entered information is kept. */
export const fail = (path: string, msg: string): never => redirect(withParam(path, 'error', msg));
/** Plain-language version of a database error, so people are not shown raw technical text. */
export const dbError = (what: string) => `We could not ${what}. Nothing was changed. Please try again, and WhatsApp the office on +263 77 133 1008 if it keeps happening.`;

// One-time result flags used around the site; dropped when an action sends the person back to the page they were on.
const ONE_TIME = ['ok', 'error', 'saved', 'sent', 'refreshed', 'added', 'posted', 'status', 'notes', 'applied', 'progress', 'details', 'found', 'letter', 'cv', 'student', 'claimed', 'new', 'welcome', 'pw'];
/**
 * The page the action was sent from (path and filters such as ?q=), so staff keep their search and place
 * in a list after pressing a button. Falls back to `fallback` when the browser did not say.
 */
export function cameFrom(fallback: string): string {
  try {
    const h = headers();
    const u = new URL(h.get('referer') || '');
    if (u.host !== h.get('host')) return fallback;
    ONE_TIME.forEach(k => u.searchParams.delete(k));
    const qs = u.searchParams.toString();
    return u.pathname + (qs ? `?${qs}` : '');
  } catch { return fallback; }
}
