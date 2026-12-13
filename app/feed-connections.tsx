'use client';

import { useEffect, useState } from 'react';
import { cloud } from '../lib/proposals';
import { feedRequest } from '../lib/feed-client';

export function FeedConnections() {
  const [feeds, setFeeds] = useState<{ id: string; calendar_id: string; last_synced_at: string | null }[]>([]);
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!cloud) return;
    let active = true;
    void feedRequest().then(data => { if (active) setFeeds(data.feeds); }).catch(() => { if (active) setStatus('Gekoppelde roosters konden niet worden geladen.'); });
    return () => { active = false; };
  }, []);
  if (!cloud) return null;
  return <section className="form-grid">
    {feeds.length > 0 && <h2>Gekoppelde roosters</h2>}
    {feeds.map(feed => <div className="wrap" key={feed.id}>
      <span>Magister {feed.last_synced_at ? '· ' + new Date(feed.last_synced_at).toLocaleString('nl-NL') : ''}</span>
      <button className="danger" onClick={async () => {
        if (!window.confirm('Wil je deze roosterlink ontkoppelen?')) return;
        try { await feedRequest({ action: 'disconnect', id: feed.id }); setFeeds(current => current.filter(item => item.id !== feed.id)); setStatus('Roosterlink ontkoppeld.'); }
        catch { setStatus('Ontkoppelen is mislukt.'); }
      }}>Ontkoppelen</button>
    </div>)}
    <p role="status">{status}</p>
  </section>;
}

export function FeedRefresh() {
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!cloud) return;
    let current = true;
    let busy = false;
    const refresh = async () => {
      if (busy || document.hidden || !navigator.onLine) return;
      busy = true;
      try { await feedRequest({ action: 'refresh' }); if (current) setStatus(''); }
      catch { if (current) setStatus('Je rooster kon niet worden bijgewerkt. Je huidige afspraken blijven beschikbaar.'); }
      finally { busy = false; }
    };
    const first = setTimeout(() => { void refresh(); }, 8000);
    const timer = setInterval(() => { void refresh(); }, 15 * 60000);
    window.addEventListener('online', refresh);
    return () => { current = false; clearTimeout(first); clearInterval(timer); window.removeEventListener('online', refresh); };
  }, []);
  return status ? <p className="feed-status" role="status">{status}</p> : null;
}
