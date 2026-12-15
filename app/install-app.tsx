'use client';

import { useEffect, useState } from 'react';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallEvent); };
    const done = () => { setInstalled(true); setPrompt(null); };
    setInstalled(window.matchMedia('(display-mode: standalone)').matches);
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', capture); window.removeEventListener('appinstalled', done); };
  }, []);
  return <section className="form-grid">
    <h2>App installeren</h2>
    {installed ? <p>Je gebruikt Morwin Agenda als app.</p> : prompt ? <button className="primary" onClick={async () => {
      await prompt.prompt(); await prompt.userChoice; setPrompt(null);
    }}>Morwin Agenda installeren</button> : <p>iPhone: open deze website in Safari en kies Delen → Zet op beginscherm. Chrome: open het browsermenu en kies Morwin Agenda installeren als die optie beschikbaar is.</p>}
  </section>;
}
