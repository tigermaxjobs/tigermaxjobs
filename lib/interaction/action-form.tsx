'use client';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, useTransition, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { announce, markSubmitted, navStart, setDirty, toast } from './bus';

// What every control inside a form needs to know while the form is being sent.
type Busy = { busy: boolean; name: string | null; value: string | null };
const Ctx = createContext<Busy | null>(null);
export const useFormBusy = () => useContext(Ctx);

const isRedirect = (e: unknown) => typeof (e as any)?.digest === 'string' && (e as any).digest.startsWith('NEXT_REDIRECT');
const isNotFound = (e: unknown) => (e as any)?.digest === 'NEXT_NOT_FOUND';
const SNAP_TTL = 15 * 60 * 1000;
// Safety copies are short-lived and stay in this browser tab only. Old ones are removed whenever a form loads.
const purgeDrafts = (all = false) => {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (!k?.startsWith('tmx:form:')) continue;
      const at = all ? 0 : (JSON.parse(sessionStorage.getItem(k) || '{}').at || 0);
      if (Date.now() - at > SNAP_TTL) sessionStorage.removeItem(k);
    }
  } catch { /* storage unavailable */ }
};

type Props = {
  action: (data: FormData) => Promise<void>;
  children: ReactNode;
  className?: string; style?: CSSProperties; id?: string;
  /** Warn before leaving the page when fields were changed and not saved. */
  warnUnsaved?: boolean;
  /** Empty the fields after the server confirms success (for "add another" style forms). */
  resetOnSuccess?: boolean;
  /** Stable name used to keep a safety copy of typed fields. Defaults to the form id or its position. */
  name?: string;
  /** For Sign out: remove every safety copy from this browser tab. */
  clearsDrafts?: boolean;
};

/**
 * Every form that changes something on the site uses this instead of <form>.
 * - Sends once: a second click or Enter while it is being sent does nothing.
 * - Tells its buttons and upload fields that it is busy (spinner, status label, disabled).
 * - Keeps what the person typed. Fields are only emptied after the server confirms success.
 * - If the connection drops or the server fails, shows an error with a Retry button; nothing typed is lost.
 * - Still works as a normal form before the page's JavaScript has loaded.
 */
export default function ActionForm({ action, children, className, style, id, warnUnsaved, resetOnSuccess, name, clearsDrafts }: Props) {
  const auto = useId();
  const pathname = usePathname();
  const key = `tmx:form:${pathname}:${name || id || auto}`;
  const ref = useRef<HTMLFormElement>(null);
  const lock = useRef(false);
  const [state, setState] = useState<Busy>({ busy: false, name: null, value: null });
  // React keeps this true until the server has answered AND the page it sent us to is on screen.
  const [working, startWork] = useTransition();
  const wasWorking = useRef(false);

  // Safety copy of typed fields (never passwords or files), restored if the page had to be redrawn after an error.
  const snapshot = useCallback(() => {
    const form = ref.current; if (!form) return;
    const fields: [string, string, boolean | null][] = [];
    for (const el of Array.from(form.elements) as HTMLInputElement[]) {
      if (!el.name || el.type === 'password' || el.type === 'file' || el.type === 'hidden' || el.type === 'submit' || el.tagName === 'BUTTON') continue;
      fields.push([el.name, el.value, el.type === 'checkbox' || el.type === 'radio' ? el.checked : null]);
    }
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), fields })); } catch { /* private mode: skip */ }
  }, [key]);

  const restore = useCallback(() => {
    const form = ref.current; if (!form) return;
    let saved: { at: number; fields: [string, string, boolean | null][] } | null = null;
    try { saved = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch { /* ignore */ }
    if (!saved || Date.now() - saved.at > SNAP_TTL) return;
    const seen: Record<string, number> = {};
    for (const [n, v, checked] of saved.fields) {
      const all = Array.from(form.querySelectorAll<HTMLInputElement>(`[name="${CSS.escape(n)}"]`));
      const el = checked === null ? all[seen[n] ?? 0] : all.find(x => x.value === v);
      seen[n] = (seen[n] ?? 0) + 1;
      if (!el) continue;
      if (checked === null) { if (el.value !== v) el.value = v; } else el.checked = checked;
    }
  }, [key]);
  const forget = useCallback(() => { try { sessionStorage.removeItem(key); } catch { /* ignore */ } }, [key]);

  // After a full page reload that came back with an error, put the typed fields back.
  useEffect(() => {
    purgeDrafts();
    if (new URLSearchParams(window.location.search).has('error')) { restore(); if (warnUnsaved) setDirty(key, true); }
    else forget();
    return () => setDirty(key, false);
  }, [restore, forget, key, warnUnsaved]);

  // Warn before closing the tab or reloading with unsaved changes.
  useEffect(() => {
    if (!warnUnsaved) return;
    const form = ref.current; if (!form) return;
    const mark = () => setDirty(key, true);
    const unload = (e: BeforeUnloadEvent) => { if (form.dataset.dirty === '1' && !lock.current) { e.preventDefault(); e.returnValue = ''; } };
    const onInput = () => { form.dataset.dirty = '1'; mark(); };
    form.addEventListener('input', onInput); form.addEventListener('change', onInput);
    window.addEventListener('beforeunload', unload);
    return () => { form.removeEventListener('input', onInput); form.removeEventListener('change', onInput); window.removeEventListener('beforeunload', unload); };
  }, [warnUnsaved, key]);

  // True once the browser has started leaving the site (for example to Paynow). The button then stays busy.
  const leaving = useRef(false);
  useEffect(() => {
    const out = () => { if (lock.current) leaving.current = true; };
    const back = (e: PageTransitionEvent) => { if (e.persisted) { leaving.current = false; lock.current = false; setState({ busy: false, name: null, value: null }); } };
    window.addEventListener('beforeunload', out); window.addEventListener('pagehide', out); window.addEventListener('pageshow', back);
    return () => { window.removeEventListener('beforeunload', out); window.removeEventListener('pagehide', out); window.removeEventListener('pageshow', back); };
  }, []);

  // The server has answered and the resulting page is drawn: read the outcome from the address.
  const settle = useCallback(() => {
    if (leaving.current) return; // going to another site (Paynow): stay busy so nothing can be pressed twice
    const failed = new URLSearchParams(window.location.search).has('error');
    const form = ref.current;
    lock.current = false;
    setState({ busy: false, name: null, value: null });
    if (failed || crashed.current) { crashed.current = false; return; } // keep every field exactly as the person left it
    forget();
    if (form) { delete form.dataset.dirty; setDirty(key, false); if (resetOnSuccess) form.reset(); }
  }, [forget, key, resetOnSuccess]);
  const crashed = useRef(false);
  useEffect(() => {
    if (wasWorking.current && !working) setTimeout(settle, 0);
    wasWorking.current = working;
  }, [working, settle]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return; // already being sent
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const retry = () => form.requestSubmit(submitter && submitter.isConnected ? submitter : undefined);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      toast({ kind: 'error', message: 'You are offline. Nothing was sent and everything you entered is still here. Reconnect, then try again.', action: { label: 'Try again', run: retry } });
      return;
    }
    const data = new FormData(form);
    if (submitter?.name) data.append(submitter.name, submitter.value);
    lock.current = true;
    if (clearsDrafts) purgeDrafts(true);
    setState({ busy: true, name: submitter?.name || null, value: submitter?.value ?? null });
    if (!clearsDrafts) snapshot();
    announce(submitter?.dataset.pending || 'Working, please wait.');
    markSubmitted();
    startWork(async () => {
      try {
        await action(data);
      } catch (err) {
        if (isRedirect(err)) return; // the server is sending us to a page; that is a normal finish
        crashed.current = true;
        const message = isNotFound(err) ? 'That item no longer exists. Refresh the page and try again.'
          : 'We could not reach the server, so nothing was saved. Everything you entered is still here. Check your connection and try again.';
        toast({ kind: 'error', message, action: { label: 'Try again', run: retry } });
      }
    });
  }

  return (
    <Ctx.Provider value={state}>
      <form ref={ref} action={action} onSubmit={onSubmit} className={className} style={style} id={id} aria-busy={state.busy || undefined}>
        {children}
      </form>
    </Ctx.Provider>
  );
}

/**
 * Search and filter forms (they only change the address). Shows the button as busy and moves without
 * reloading the whole page, so the header, scroll position and anything typed elsewhere stay put.
 */
export function SearchForm({ action, children, className, style }: { action: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  const router = useRouter();
  const [state, setState] = useState<Busy>({ busy: false, name: null, value: null });
  const target = useRef('');
  useEffect(() => {
    if (!state.busy) return;
    // Busy ends when the address shows the search (or after a pause if it was the same search again).
    const t = setInterval(() => { if (window.location.pathname + window.location.search === target.current) setState({ busy: false, name: null, value: null }); }, 80);
    const stop = setTimeout(() => setState({ busy: false, name: null, value: null }), 20_000);
    return () => { clearInterval(t); clearTimeout(stop); };
  }, [state.busy]);
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.busy) return;
    const [path, hash] = action.split('#');
    const q = new URLSearchParams();
    new FormData(e.currentTarget).forEach((v, k) => { if (typeof v === 'string' && v.trim()) q.set(k, v.trim()); });
    const qs = q.toString();
    target.current = qs ? `${path}?${qs}` : path;
    if (window.location.pathname + window.location.search === target.current) { router.refresh(); toast({ kind: 'info', message: 'These are already the results for that search.' }); return; }
    setState({ busy: true, name: null, value: null });
    announce('Searching, please wait.');
    navStart();
    router.push(target.current + (hash ? `#${hash}` : ''));
  }
  return <Ctx.Provider value={state}><form action={action} onSubmit={onSubmit} className={className} style={style} role="search" aria-busy={state.busy || undefined}>{children}</form></Ctx.Provider>;
}
