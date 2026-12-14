'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarCheck, Check, GraduationCap, Link2, Plus, X } from 'lucide-react';
import { configureCalendar, initialOnboarding, onboardingProgress } from '../lib/onboarding';
import type { OnboardingState } from '../lib/workspace';
import type { useWorkspace } from './use-workspace';
import { Calendars } from './panels';
type Sync = ReturnType<typeof useWorkspace>;
const titles = ['Welkom bij Agenda', 'Hoe mogen we je noemen?', 'Jouw eerste agenda', 'Je schoolrooster', 'Je eerste afspraak', 'Samen een moment vinden'];
export function updateOnboarding(sync: Sync, patch: Partial<OnboardingState>) {
  sync.setPreferences(current => ({ ...current, onboarding: { ...(current.onboarding || initialOnboarding({ ...sync.data, preferences: current })), ...patch } }));
}
export function Onboarding({ sync, suspended, createEvent, openSharing, finish }: { sync: Sync; suspended: boolean; createEvent: () => void; openSharing: () => void; finish: () => void }) {
  const { preferences, calendars } = sync.data;
  const state = preferences.onboarding;
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [calendarId, setCalendarId] = useState('personal');
  const [calendarName, setCalendarName] = useState('Persoonlijk');
  const [color, setColor] = useState('#834be8');
  const progress = onboardingProgress(sync.data);
  const step = Math.max(0, Math.min(5, state?.step || 0));
  const patch = (value: Partial<OnboardingState>) => updateOnboarding(sync, value);
  const close = () => { patch({ status: 'skipped' }); finish(); };
  useEffect(() => {
    if (!sync.user || sync.status !== 'saved' || state || sync.recovering) return;
    sync.setPreferences(current => current.onboarding ? current : { ...current, onboarding: initialOnboarding({ ...sync.data, preferences: current }) });
  }, [sync.user?.id, sync.status, state, sync.recovering, sync.setPreferences]);
  useEffect(() => {
    if (!state) return;
    const updates: Partial<OnboardingState> = {};
    if (progress.event && !state.eventDone) updates.eventDone = true;
    if (progress.school && !state.schoolDone) updates.schoolDone = true;
    if (Object.keys(updates).length) patch(updates);
  }, [progress.event, progress.school, state?.eventDone, state?.schoolDone]);
  useEffect(() => { setName(preferences.displayName?.trim() || sync.user?.displayName || ''); }, [sync.user?.id, sync.user?.displayName, preferences.displayName]);
  const selected = calendars.find(item => item.id === calendarId) || calendars[0];
  useEffect(() => {
    if (selected) { setCalendarId(selected.id); setCalendarName(selected.title); setColor(selected.color); }
  }, [selected?.id, selected?.title, selected?.color]);
  const open = state?.status === 'active' && !suspended && !sync.recovering && sync.status !== 'conflict';
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  useEffect(() => { if (open) dialog.current?.querySelector<HTMLElement>('h2')?.focus(); }, [open, step]);
  if (!state) return null;
  const actions = (submit = false) => <div className="onboarding-actions"><button className="control" type="button" onClick={() => patch({ step: step - 1 })}>Terug</button><button className="text-button" type="button" onClick={() => patch({ step: step + 1 })}>Deze stap overslaan</button><button className="primary row" type={submit ? 'submit' : 'button'} onClick={submit ? undefined : () => patch({ step: step + 1 })}>{submit ? 'Opslaan en verder' : 'Verder'}<ArrowRight /></button></div>;
  return <dialog ref={dialog} className="card onboarding-dialog" aria-labelledby="onboarding-title" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="onboarding-top"><span className="onboarding-badge"><CalendarCheck />Aan de slag</span><button aria-label="Onboarding sluiten" onClick={close}><X /></button></div>
    <progress max={5} value={step} aria-label="Voortgang onboarding" />
    <p className="onboarding-step">{step ? 'Stap ' + step + ' van 5' : 'Een paar korte stappen. Jij kiest wat je invult.'}</p>
    <h2 id="onboarding-title" tabIndex={-1}>{titles[step]}</h2>
    {step === 0 && <><p>Afspraken, taken en je schoolrooster op één plek. We helpen je op weg; alles kun je later aanpassen.</p><div className="onboarding-actions"><button className="control" onClick={close}>Overslaan</button><button className="primary row" onClick={() => patch({ step: 1 })}>Aan de slag<ArrowRight /></button></div></>}
    {step === 1 && <form className="form-grid" onSubmit={event => { event.preventDefault(); const displayName = name.trim(); if (displayName) sync.setPreferences(current => ({ ...current, displayName, onboarding: { ...current.onboarding!, profileDone: true, step: 2 } })); }}>
      <p>Deze naam zie je in je agenda. {sync.user?.displayName && 'Je Google-profielnaam is alvast ingevuld.'}</p><label>Je naam<input required autoComplete="name" maxLength={60} value={name} onChange={event => setName(event.target.value)} /></label>{actions(true)}
    </form>}
    {step === 2 && <form className="form-grid" onSubmit={event => { event.preventDefault(); sync.setCalendars(current => configureCalendar({ ...sync.data, calendars: current }, calendarId, calendarName, color)); patch({ calendarDone: true, step: 3 }); }}>
      <p>Je persoonlijke agenda staat al klaar. Kies een naam en kleur; er wordt geen dubbele agenda aangemaakt.</p>
      <label>Agenda<select value={calendarId} onChange={event => setCalendarId(event.target.value)}>{calendars.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <div className="onboarding-calendar-fields"><label>Naam<input required maxLength={60} value={calendarName} onChange={event => setCalendarName(event.target.value)} /></label><label>Kleur<input type="color" value={color} onChange={event => setColor(event.target.value)} /></label></div>{actions(true)}
    </form>}
    {step === 3 && <><p>Optioneel: koppel je Magister iCalendar-link of importeer een ICS-bestand. Geen schoolrooster? Ga gerust verder.</p>
      {progress.school && <p className="onboarding-success" role="status"><Check />Rooster gekoppeld of geïmporteerd.</p>}
      <Calendars onboarding calendars={calendars} setCalendars={sync.setCalendars} setEvents={sync.setEvents} onSchoolConnected={() => patch({ schoolDone: true })} />{actions()}
    </>}
    {step === 4 && <><p>Voeg iets toe dat echt in je agenda hoort. Je gebruikt het gewone afsprakenformulier.</p>
      {progress.event ? <p className="onboarding-success" role="status"><Check />Je eerste afspraak staat in je agenda.</p> : <button className="control row" onClick={createEvent}><Plus />Afspraak toevoegen</button>}{actions()}
    </>}
    {step === 5 && <><p>Met een beschikbaarheidslink zien anderen alleen wanneer je bezet bent. Namen en details blijven privé. Je kiest zelf de periode en kunt de link intrekken.</p>
      <button className="control row" onClick={() => { patch({ status: 'completed' }); openSharing(); }}><Link2 />Beschikbaarheid proberen</button>
      <div className="onboarding-actions"><button className="control" onClick={() => patch({ step: 4 })}>Terug</button><button className="primary" onClick={() => { patch({ status: 'completed' }); finish(); }}>Klaar, naar mijn agenda</button></div>
    </>}
    <p className="onboarding-footnote">Je voortgang wordt bij je account bewaard. <a href="/privacy.html" target="_blank" rel="noreferrer">Privacy</a></p>
  </dialog>;
}
export function GettingStarted({ sync, createEvent, openSchool, openSharing }: { sync: Sync; createEvent: () => void; openSchool: () => void; openSharing: () => void }) {
  const state = sync.data.preferences.onboarding;
  const progress = onboardingProgress(sync.data);
  const cards = [
    { done: progress.event, title: 'Voeg je eerste afspraak toe', text: 'Plan iets in je persoonlijke agenda.', Icon: CalendarCheck, action: createEvent },
    { done: progress.school, title: 'Importeer je schoolrooster', text: 'Koppel Magister of een ICS-bestand.', Icon: GraduationCap, action: openSchool },
    { done: progress.share, title: 'Deel je beschikbaarheid', text: 'Laat alleen vrije en bezette tijden zien.', Icon: Link2, action: openSharing },
  ];
  const count = cards.filter(item => item.done).length;
  if (!state || state.status === 'active' || state.dismissed || count === 3) return null;
  return <section className="card getting-started" aria-labelledby="getting-started-title">
    <div className="card-heading"><div><h2 id="getting-started-title">Aan de slag</h2><p>{count} van 3 afgerond · kies wat voor jou handig is</p></div><button aria-label="Aan de slag verbergen" onClick={() => updateOnboarding(sync, { dismissed: true })}><X /></button></div>
    <progress value={count} max={3} aria-label="Voltooide starttaken" />
    <div className="getting-started-grid">{cards.map(({ done, title, text, Icon, action }) => <button key={title} className="getting-started-item" disabled={done} onClick={action}><span className={done ? 'onboarding-success' : 'onboarding-badge'}>{done ? <Check /> : <Icon />}</span><strong>{title}</strong><small>{done ? 'Afgerond' : text}</small>{!done && <ArrowRight aria-hidden="true" />}</button>)}</div>
  </section>;
}

