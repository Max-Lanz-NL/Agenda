'use client';

import { useEffect, useState, useRef } from 'react';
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

export function FeedRefresh({ show = true }: { show?: boolean }) {
  const [status,setStatus]=useState(''), [last,setLast]=useState(''), [working,setWorking]=useState(false);
  const refreshRef=useRef<() => Promise<void>>(async()=>{});
  useEffect(()=>{
    if(!cloud)return;let active=true,busy=false;
    const metadata=async()=>{const result=await feedRequest();const dates=result.feeds.map(feed=>feed.last_synced_at).filter(Boolean).sort();if(active)setLast(dates.at(0)||'');};
    const refresh=async(force=false)=>{
      if(busy||document.hidden||!navigator.onLine)return;busy=true;if(active)setWorking(true);
      try{await feedRequest({action:'refresh',force});await metadata();if(active)setStatus('');}
      catch{if(active)setStatus('Rooster bijwerken mislukt. Je opgeslagen rooster blijft zichtbaar.');}
      finally{busy=false;if(active)setWorking(false);}
    };
    refreshRef.current=()=>refresh(true);void metadata().catch(()=>{});
    const first=setTimeout(()=>void refresh(),8000),timer=setInterval(()=>void refresh(),15*60000);
    const online=()=>void refresh();window.addEventListener('online',online);document.addEventListener('visibilitychange',online);
    return()=>{active=false;clearTimeout(first);clearInterval(timer);window.removeEventListener('online',online);document.removeEventListener('visibilitychange',online);};
  },[]);
  if(!show || (!last&&!status))return null;
  return <div className="feed-status-summary"><span role="status">{status || 'Rooster bijgewerkt '+new Date(last).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span><button disabled={working} onClick={()=>void refreshRef.current()}>{working?'Bijwerken…':'Verversen'}</button></div>;
}
