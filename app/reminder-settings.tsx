'use client';
import { useEffect, useState } from 'react';
import { cloud } from '../lib/proposals';

async function request(action?: string, subscription?: PushSubscription | null, lead=10, details=false) {
  const { data } = await cloud!.auth.getSession();
  const response = await fetch('/api/reminders', { method: action?'POST':'GET', headers: { Authorization:'Bearer '+data.session?.access_token,'Content-Type':'application/json' }, body: action?JSON.stringify({action,subscription:subscription?.toJSON(),lead,details}):undefined });
  if (!response.ok) throw new Error('Herinneringen instellen lukt nu niet. Controleer je verbinding en probeer opnieuw.');
  return response.json();
}
export async function stopDeviceReminders() {
  if (!cloud || !('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager?.getSubscription();
  if (subscription) { await subscription.unsubscribe(); await request('unsubscribe', subscription).catch(() => {}); }
  localStorage.removeItem('morwin-reminder-settings');
}
export function ReminderSettings() {
  const [lead,setLead]=useState(10),[details,setDetails]=useState(false),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
  useEffect(()=>{
    try {const saved=JSON.parse(localStorage.getItem('morwin-reminder-settings')||'null');if(saved){setLead(saved.lead);setDetails(saved.details);}}
    catch {}
    if ('serviceWorker' in navigator) void navigator.serviceWorker.getRegistration('/').then(registration=>registration?.pushManager?.getSubscription()).then(subscription=>setEnabled(!!subscription)).catch(()=>{});
  },[]);
  if (!cloud) return null;
  const enable=async()=>{
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(ios&&!window.matchMedia('(display-mode: standalone)').matches&&!(navigator as Navigator & {standalone?:boolean}).standalone){setStatus('Voeg Morwin eerst toe aan je beginscherm via Delen → Zet op beginscherm. Open daarna de app om herinneringen aan te zetten.');return;}
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {setStatus('Open Morwin via het beginscherm van je iPhone om herinneringen te gebruiken.');return;}
    // Ask directly inside the tap handler: Safari requires a user gesture.
    const permission=Notification.permission==='default'?Notification.requestPermission():Promise.resolve(Notification.permission);
    setBusy(true);setStatus('');
    try {
      if(await permission!=='granted') {setStatus('Meldingen zijn niet toegestaan. Je kunt dit aanpassen in de instellingen van je telefoon.');return;}
      const config=await request();if(!config.available||!config.publicKey)throw new Error('De herinneringenservice is nog niet beschikbaar.');
      const registration=await navigator.serviceWorker.getRegistration('/');if(!registration)throw new Error('Open de online app opnieuw en probeer nogmaals.');
      const raw=atob(config.publicKey.replace(/-/g,'+').replace(/_/g,'/'));
      const subscription=await registration.pushManager.getSubscription()||await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,char=>char.charCodeAt(0))});
      await request('subscribe',subscription,lead,details);localStorage.setItem('morwin-reminder-settings',JSON.stringify({lead,details}));setEnabled(true);setStatus('Herinneringen ingesteld op dit apparaat.');
    }catch(error){setStatus((error as Error).message);}finally{setBusy(false);}
  };
  return <section className="form-grid reminder-settings"><h2>Herinneringen</h2><p>Ontvang een melding voor je zichtbare afspraken en lessen, ook als Morwin gesloten is. Op iPhone gebruik je hiervoor de app op je beginscherm.</p>
    <label>Van tevoren<select value={lead} onChange={event=>setLead(Number(event.target.value))}>{[5,10,15,30,60].map(minutes=><option key={minutes} value={minutes}>{minutes} minuten</option>)}</select></label>
    <label className="check"><input type="checkbox" checked={details} onChange={event=>setDetails(event.target.checked)}/>Afspraaknamen en lokaal tonen in meldingen</label>
    <div className="wrap"><button className="primary" disabled={busy} onClick={()=>void enable()}>{enabled?'Instellingen opslaan':'Herinneringen aanzetten'}</button>{enabled&&<><button className="control" disabled={busy} onClick={async()=>{setBusy(true);try{const registration=await navigator.serviceWorker.getRegistration('/');await request('test',await registration?.pushManager?.getSubscription(),lead,details);setStatus('Testmelding verstuurd.');}catch(error){setStatus((error as Error).message);}finally{setBusy(false);}}}>Testmelding</button><button className="control" disabled={busy} onClick={async()=>{setBusy(true);try{await stopDeviceReminders();setEnabled(false);setStatus('Herinneringen uitgezet op dit apparaat.');}catch(error){setStatus((error as Error).message);}finally{setBusy(false);}}}>Uitzetten</button></>}</div><p role="status">{status}</p>
  </section>;
}
