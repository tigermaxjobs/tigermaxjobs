'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * For results that arrive later (a Paynow payment being approved on a phone). Asks the server again every
 * few seconds and redraws the page with whatever the server says. It never guesses the result. After
 * `minutes` it stops and offers a button, so a page left open does not keep calling the server.
 */
export default function AutoRefresh({ everySeconds = 6, minutes = 4, what = 'payment' }: { everySeconds?: number; minutes?: number; what?: string }) {
  const router = useRouter();
  const [checks, setChecks] = useState(0);
  const [last, setLast] = useState('');
  const max = Math.floor((minutes * 60) / everySeconds);
  const running = checks < max;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        router.refresh();
        setLast(new Date().toLocaleTimeString('en-GB'));
      }
      setChecks(c => c + 1);
    }, everySeconds * 1000);
    return () => clearTimeout(t);
  }, [checks, running, everySeconds, router]);
  return (
    <p className="muted waiting" role="status" style={{ margin: 0 }}>
      {running
        ? <><span className="spinner" aria-hidden /> Checking the {what} every {everySeconds} seconds{last ? `. Last checked ${last}` : ''}. You can leave this page safely: the {what} is still recorded when it is confirmed, and you can come back to this link at any time.</>
        : <>We have stopped checking automatically. <button type="button" className="ghost sm" onClick={() => setChecks(0)}>Check again</button></>}
    </p>
  );
}
