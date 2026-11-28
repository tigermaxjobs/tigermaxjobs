'use client';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { announce, clearUnsaved, confirmDialog, hasUnsaved, takeSubmitted, toast, type ConfirmInput, type ToastInput } from './bus';

/**
 * Mounted once in app/layout.tsx. Provides, for every page:
 *  - toast notifications               (toast())
 *  - screen-reader status announcements (announce())
 *  - a confirmation dialog              (confirmDialog())
 *  - the navigation progress bar and "unsaved changes" guard for links
 *  - results of the last action read from the address (?ok= / ?error=) or from on-page notices
 */
export default function InteractionRoot() {
  return (
    <>
      <Announcer />
      <Toaster />
      <ConfirmHost />
      <Suspense fallback={null}><Navigation /></Suspense>
    </>
  );
}

// ── Screen-reader announcements ──────────────────────────
function Announcer() {
  const [polite, setPolite] = useState('');
  const [urgent, setUrgent] = useState('');
  useEffect(() => {
    const on = (e: Event) => {
      const { message, urgent: u } = (e as CustomEvent).detail as { message: string; urgent: boolean };
      // Clear first so the same message twice in a row is still read out.
      (u ? setUrgent : setPolite)('');
      setTimeout(() => (u ? setUrgent : setPolite)(message), 60);
    };
    window.addEventListener('tmx:announce', on);
    return () => window.removeEventListener('tmx:announce', on);
  }, []);
  return (
    <>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{polite}</div>
      <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">{urgent}</div>
    </>
  );
}

// ── Toasts ───────────────────────────────────────────────
type Shown = ToastInput & { id: number };
function Toaster() {
  const [list, setList] = useState<Shown[]>([]);
  const next = useRef(1);
  const close = useCallback((id: number) => setList(l => l.filter(t => t.id !== id)), []);
  useEffect(() => {
    const on = (e: Event) => {
      const t = { ...((e as CustomEvent).detail as ToastInput), id: next.current++ };
      // The same message is not stacked twice.
      setList(l => [...l.filter(x => x.message !== t.message), t].slice(-4));
      if (t.kind !== 'error') setTimeout(() => close(t.id), 7000);
    };
    window.addEventListener('tmx:toast', on);
    return () => window.removeEventListener('tmx:toast', on);
  }, [close]);
  return (
    <div className="toasts" role="region" aria-label="Notifications">
      {list.map(t => (
        <div key={t.id} className={`toast ${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
          <span className="toast-mark" aria-hidden>{t.kind === 'success' ? '✓' : t.kind === 'error' ? '!' : 'i'}</span>
          <span className="toast-text"><span className="sr-only">{t.kind === 'error' ? 'Problem: ' : t.kind === 'success' ? 'Done: ' : ''}</span>{t.message}</span>
          {t.action && <button type="button" className="sm" onClick={() => { close(t.id); t.action!.run(); }}>{t.action.label}</button>}
          <button type="button" className="toast-close" aria-label="Close this message" onClick={() => close(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

// ── Confirmation dialog ──────────────────────────────────
function ConfirmHost() {
  const ref = useRef<HTMLDialogElement>(null);
  const [ask, setAsk] = useState<(ConfirmInput & { resolve: (v: boolean) => void }) | null>(null);
  useEffect(() => {
    const on = (e: Event) => setAsk((e as CustomEvent).detail);
    window.addEventListener('tmx:confirm', on);
    return () => window.removeEventListener('tmx:confirm', on);
  }, []);
  useEffect(() => { if (ask && ref.current && !ref.current.open) ref.current.showModal(); }, [ask]);
  const answer = (yes: boolean) => { ask?.resolve(yes); ref.current?.close(); setAsk(null); };
  return (
    <dialog ref={ref} className="confirm" aria-labelledby="confirm-title" aria-describedby={ask?.body ? 'confirm-body' : undefined}
      onCancel={e => { e.preventDefault(); answer(false); }} onClick={e => { if (e.target === ref.current) answer(false); }}>
      {ask && <>
        <h2 id="confirm-title">{ask.title}</h2>
        {ask.body && <p id="confirm-body">{ask.body}</p>}
        <div className="row confirm-actions">
          <button type="button" className="ghost" autoFocus onClick={() => answer(false)}>{ask.cancelLabel || 'Cancel'}</button>
          <button type="button" className={ask.danger ? 'danger' : 'gold'} onClick={() => answer(true)}>{ask.confirmLabel || 'Confirm'}</button>
        </div>
      </>}
    </dialog>
  );
}

// ── Navigation progress, link guard and action results ───
function Navigation() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const pendingLink = useRef<HTMLElement | null>(null);
  const first = useRef(true);

  const stop = useCallback(() => {
    setLoading(false); setSlow(false);
    pendingLink.current?.removeAttribute('data-nav-pending');
    pendingLink.current = null;
  }, []);

  // A page has arrived: stop the bar, announce it and show the result of the action that led here.
  useEffect(() => {
    stop();
    const submitted = takeSubmitted();
    const params = new URLSearchParams(window.location.search);
    const ok = params.get('ok'), error = params.get('error');
    let late: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      if (window.location.pathname !== pathname) return; // the person has already moved on
      const main = document.querySelector('main');
      const flashes = Array.from(main?.querySelectorAll<HTMLElement>('[data-flash]') || []);
      const errorShown = !!error && flashes.some(f => f.dataset.flash === 'error');
      if (ok) toast({ kind: 'success', message: ok });
      if (error && !errorShown) toast({ kind: 'error', message: error });
      // A message already in view needs no toast. One that is off screen (the person is further down the page,
      // at the form they just sent) is repeated as a toast, so they see it without being moved away from the form.
      const inView = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.top >= 56 && r.bottom <= window.innerHeight; };
      if (submitted) for (const f of flashes) if (!inView(f)) toast({ kind: f.dataset.flash === 'error' ? 'error' : f.dataset.flash === 'info' ? 'info' : 'success', message: (f.textContent || '').trim() });
      // One-time messages are removed from the address so a refresh or the Back button does not repeat them.
      if (ok || (error && !errorShown)) {
        params.delete('ok'); if (!errorShown) params.delete('error');
        const qs = params.toString();
        window.history.replaceState(window.history.state, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
      }
      if (!first.current && !ok && !error && !flashes.length) announce(`${document.title.split(' — ')[0]} page loaded.`);
      first.current = false;
    };
    // While the loading placeholder is on screen the real page has not arrived yet: wait for it.
    let watch: MutationObserver | null = null;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    const t = setTimeout(() => {
      const main = document.querySelector('main');
      if (!main?.querySelector('.skeleton')) { show(); return; }
      watch = new MutationObserver(() => { if (!main.querySelector('.skeleton')) { watch?.disconnect(); watch = null; clearTimeout(giveUp); late = setTimeout(show, 50); } });
      watch.observe(main, { childList: true, subtree: true });
      giveUp = setTimeout(() => { watch?.disconnect(); watch = null; show(); }, 60_000);
    }, 150);
    return () => { clearTimeout(t); clearTimeout(giveUp); clearTimeout(late); watch?.disconnect(); };
  }, [pathname, search, stop]);

  useEffect(() => {
    const start = (el?: HTMLElement | null) => {
      setLoading(true);
      if (el) { pendingLink.current = el; el.setAttribute('data-nav-pending', ''); }
    };
    const onClick = async (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.('a');
      if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return; // WhatsApp, phone, email and outside links
      const same = url.pathname === window.location.pathname && url.search === window.location.search;
      if (same) return; // a jump within the page
      if (hasUnsaved()) {
        e.preventDefault(); e.stopPropagation();
        const leave = await confirmDialog({ title: 'Leave without saving?', body: 'You have changes on this page that are not saved yet. If you leave now they will be lost.', confirmLabel: 'Leave without saving', cancelLabel: 'Stay on this page', danger: true });
        if (!leave) return;
        clearUnsaved();
        start(a);
        router.push(url.pathname + url.search + url.hash);
        return;
      }
      start(a);
    };
    const onNav = () => start();
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) stop(); };
    document.addEventListener('click', onClick, true);
    window.addEventListener('tmx:nav', onNav);
    window.addEventListener('pageshow', onShow);
    return () => { document.removeEventListener('click', onClick, true); window.removeEventListener('tmx:nav', onNav); window.removeEventListener('pageshow', onShow); };
  }, [router, stop]);

  // Honest slow-connection notice instead of a bar that pretends to know how far along it is.
  useEffect(() => {
    if (!loading) return;
    const a = setTimeout(() => { setSlow(true); announce('Still loading. The connection is slow.'); }, 6000);
    return () => clearTimeout(a);
  }, [loading]);

  return (
    <>
      <div className={`navbar-progress ${loading ? 'on' : ''}`} aria-hidden><i /></div>
      {slow && <div className="nav-slow" role="status">Still loading. The connection is slow or the site is waking up. Please wait, there is no need to tap again.</div>}
    </>
  );
}
