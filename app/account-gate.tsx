'use client';

import { useEffect, useState } from 'react';
import { cloud } from '../lib/proposals';

export function AccountGate({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(!!cloud);
  const [allowed, setAllowed] = useState(!cloud);
  const [publicPage, setPublicPage] = useState(false);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => {
    setPublicPage(new URLSearchParams(location.search).has('vrij'));
    if (!cloud) return;
    const { data: { subscription } } = cloud.auth.onAuthStateChange((_event, session) => {
      setAllowed(!!session); setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);
  if (publicPage || (!loading && allowed)) return children;
  if (loading) return <main className="public-page"><p role="status">Account laden…</p></main>;
  return <main className="public-page"><section className="card form-card form-grid">
    <h1>Welkom bij Agenda</h1>
    <p>Log in om je agenda op je apparaten te gebruiken.</p>
    <form className="form-grid" onSubmit={async event => {
      event.preventDefault(); setSending(true);
      try {
        const { error } = await cloud!.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname + location.search } });
        setStatus(error ? 'De inloglink kon niet worden verstuurd. Probeer het opnieuw.' : 'Open de inloglink in je e-mail op dit apparaat.');
      } catch { setStatus('Geen verbinding. Probeer het opnieuw.'); }
      finally { setSending(false); }
    }}>
      <label>E-mailadres<input autoComplete="email" type="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
      <button className="primary" disabled={sending}>{sending ? 'Versturen…' : 'Stuur inloglink'}</button>
    </form>
    <p role="status">{status}</p>
  </section></main>;
}
