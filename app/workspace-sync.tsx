'use client';

import { useEffect, useRef, useState } from 'react';
import { cloud } from '../lib/proposals';
import { chooseWorkspace, syncFingerprint, type SyncCache } from '../lib/sync-state';
import { defaults } from '../lib/calendar';
import { isWorkspace, type Workspace } from '../lib/workspace';

const empty = (): Workspace => ({ events: [], calendars: defaults, preferences: { group: true, dark: false, displayName: '' }, tasks: [] });

export function WorkspaceSync({ value, restore }: { value: Workspace; restore: (value: Workspace) => void }) {
  const latest = useRef(value);
  latest.current = value;
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  const [status, setStatus] = useState('');
  const [fetching, setFetching] = useState(true);
  const [conflict, setConflict] = useState(false);
  const [account, setAccount] = useState('');
  const [migration, setMigration] = useState<Workspace | null>(null);
  const reset = useRef<() => void>(() => {});

  useEffect(() => {
    if (!cloud) return;
    const db = cloud;
    async function workspaceRequest(body?: { data: Workspace; revision: number | null }) {
      const session = await db.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw new Error('Login required');
      const response = await fetch('/api/workspace', {
        method: body ? 'POST' : 'GET', cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 409) return { conflict: true, data: null };
      if (!response.ok) throw new Error('Workspace unavailable');
      return { conflict: false, data: await response.json() as { data: Workspace; revision: number } | null };
    }
    let active = true;
    let generation = 0;
    let userId = '';
    let baseline: Workspace | null = null;
    let revision: number | null = null;
    let serialized = '';
    let loaded = false;
    let busy = false;
    let blocked = false;
    const apply = (workspace: Workspace) => { latest.current = workspace; restoreRef.current(workspace); };


    async function selectUser(id: string) {
      if (userId === id && loaded) return;
      const ticket = ++generation;
      userId = id;
      loaded = false;
      setFetching(true);
      blocked = false;
      baseline = null;
      revision = null;
      setConflict(false);
      setAccount(id);
      setMigration(null);
      if (!id) {
        let guest = empty();
        try { const stored = JSON.parse(localStorage.getItem('agenda-v1') || 'null'); if (isWorkspace(stored)) guest = stored; } catch {}
        serialized = syncFingerprint(guest);
        loaded = true;
        apply(guest);
        setFetching(false);
        setStatus('Opgeslagen op dit apparaat');
        return;
      }
      setStatus('Agenda ophalen…');
      let cached = empty();
      let cache: SyncCache<Workspace> | null = null;
      try {
        const stored = JSON.parse(localStorage.getItem('agenda-account-' + id) || 'null');
        if (isWorkspace(stored?.value) && (stored.baseline === null || isWorkspace(stored.baseline))) {
          cache = stored; cached = stored.value;
        } else if (isWorkspace(stored)) cached = stored;
      } catch {}

      apply(cached);
      try {
        const { data } = await workspaceRequest();
        if (!active || ticket !== generation) return;
        if (data && !isWorkspace(data.data)) throw new Error();
        baseline = data?.data || null;
        revision = data?.revision ?? null;
        const selected = chooseWorkspace(cache, baseline, cached);
        const accountValue = selected.value;
        serialized = syncFingerprint(baseline || cached);
        blocked = selected.conflict;
        setConflict(blocked);
        apply(accountValue);
        loaded = true;
        setFetching(false);
        setStatus(blocked ? 'Je agenda is ook op een ander apparaat gewijzigd.' : 'Gesynchroniseerd');
        if (!data) {
          try {
            const guest = JSON.parse(localStorage.getItem('agenda-v1') || 'null');
            if (isWorkspace(guest) && (guest.events.length || guest.tasks.length)) setMigration(guest);
          } catch {}
        }
      } catch { if (active && ticket === generation) setStatus('Agenda ophalen mislukt. Vernieuw om opnieuw te proberen.'); }
    }

    async function sync() {
      if (!loaded || !userId || busy || blocked) return;
      const ticket = generation;
      const id = userId;
      busy = true;
      const snapshot = latest.current;
      const text = syncFingerprint(snapshot);
      try {
        localStorage.setItem('agenda-account-' + id, JSON.stringify({ value: snapshot, baseline, pending: text !== serialized || !baseline }));
        if (text !== serialized || !baseline) {
          setStatus('Opslaan…');
          const result = await workspaceRequest({ data: snapshot, revision: baseline ? revision : null });
          if (!active || ticket !== generation) return;
          if (result.conflict) {
            blocked = true; setConflict(true); setStatus('Je agenda is ook op een ander apparaat gewijzigd.');
            return;
          }
          if (!result.data) throw new Error("Missing workspace");
          baseline = snapshot;
          revision = result.data.revision;

          serialized = text;
        } else {
          const { data } = await workspaceRequest();
          if (!active || ticket !== generation) return;
          if (!data || !isWorkspace(data.data)) throw new Error();
          if (syncFingerprint(latest.current) === serialized) {
            baseline = data.data;
            revision = data.revision;

            serialized = syncFingerprint(data.data);
            apply(data.data);
          }
        }
        localStorage.setItem('agenda-account-' + id, JSON.stringify({ value: latest.current, baseline, pending: syncFingerprint(latest.current) !== serialized }));
        setStatus('Gesynchroniseerd');
      } catch (error) {
        console.warn('Agenda accountopslag mislukt', (error as { code?: string; name?: string })?.code || (error as { name?: string })?.name || 'onbekend');
        if (active && ticket === generation) setStatus('Offline of opslaan mislukt. Wijzigingen blijven op dit apparaat en worden opnieuw geprobeerd.');
      }
      finally { busy = false; }
    }

    reset.current = () => {
      if (!userId) return;
      localStorage.removeItem('agenda-account-' + userId);
      loaded = false;
      void selectUser(userId);
    };
    const { data: { subscription } } = db.auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id || '';
      if (id !== userId || !loaded) setTimeout(() => { if (active) void selectUser(id); }, 0);
    });
    const timer = setInterval(() => { void sync(); }, 3000);
    const focus = () => { void sync(); };
    window.addEventListener('online', focus);
    window.addEventListener('focus', focus);
    const savePending = () => {
      if (loaded && userId) localStorage.setItem('agenda-account-' + userId,
        JSON.stringify({ value: latest.current, baseline, pending: syncFingerprint(latest.current) !== serialized }));
    };
    window.addEventListener('pagehide', savePending);
    const leave = (event: BeforeUnloadEvent) => {
      if (loaded && syncFingerprint(latest.current) !== serialized) {
        localStorage.setItem('agenda-account-' + userId, JSON.stringify({ value: latest.current, baseline, pending: true }));
        event.preventDefault(); event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', leave);
    return () => {
      savePending();
      active = false; generation++;
      subscription.unsubscribe(); clearInterval(timer);
      window.removeEventListener('online', focus); window.removeEventListener('focus', focus);
      window.removeEventListener('beforeunload', leave);
      window.removeEventListener('pagehide', savePending);

    };
  }, []);

  if (!cloud) return null;
  return <div className="workspace-status">
    {fetching && <div className="overlay"><section className="card dialog form-grid"><p role="status">{status || "Agenda laden…"}</p><button className="control" onClick={() => location.reload()}>Opnieuw laden</button></section></div>}
    <p role="status">{status}</p>
    {migration && <button className="control" onClick={() => {
      if (!window.confirm('Wil je de agenda en taken van dit apparaat overzetten naar je account?')) return;
      restore(migration); setMigration(null);
    }}>Lokale agenda overzetten</button>}
    {account && conflict && <div className="wrap">
      <button className="control" onClick={() => {
        const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'agenda-lokale-wijzigingen.json'; a.click(); URL.revokeObjectURL(url);
      }}>Lokale wijzigingen downloaden</button>
      <button className="control" onClick={() => { if (window.confirm('De online versie laden en je lokale wijzigingen vervangen?')) reset.current(); }}>Online versie laden</button>
    </div>}
  </div>;
}
