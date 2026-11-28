'use client';
import { useEffect } from 'react';
import Link from 'next/link';

// Shown when a page fails to load. Offers a retry instead of a blank or broken screen.
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="auth" style={{ maxWidth: 520 }} role="alert">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="h-lg">This page did not load.</h1>
      <p className="lead">Nothing you saved earlier has been lost. This is usually a brief connection problem. Please try again.</p>
      <div className="row">
        <button className="gold" onClick={() => reset()}>Try again</button>
        <Link className="btn ghost" href="/">Go to the home page</Link>
      </div>
      <p className="muted">Still not working? WhatsApp the office on <a href="https://wa.me/263771331008">+263 77 133 1008</a>{error.digest ? <> and quote code {error.digest}</> : null}.</p>
    </div>
  );
}
