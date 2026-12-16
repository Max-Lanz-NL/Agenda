'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Task } from '../lib/workspace';
import { key } from '../lib/calendar';
import { LocalInput } from './local-input';

export function TaskBoard({ tasks, setTasks }: { tasks: Task[]; setTasks: Dispatch<SetStateAction<Task[]>> }) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const [removed, setRemoved] = useState<Task | null>(null);
  const today = key(new Date());
  const groups = [{ title: 'Vandaag', filter: (task: Task) => !task.done && !!task.due && task.due <= today }, { title: 'Later', filter: (task: Task) => !task.done && (!task.due || task.due > today) }, { title: 'Afgerond', filter: (task: Task) => task.done }];
  return <div className="daily-tasks">
    <form className="card form-grid" onSubmit={event => {
      event.preventDefault(); if (!title.trim()) return;
      setTasks(current => [...current, { id: crypto.randomUUID(), title: title.trim(), done: false, ...(due ? { due } : {}) }]); setTitle(''); setDue('');
    }}><label>Nieuwe taak<input required value={title} onChange={event => setTitle(event.target.value)} placeholder="Wat wil je doen?" /></label>
      <div className="row"><label>Datum (optioneel)<LocalInput kind="date" value={due} onChange={setDue} /></label><button className="primary"><Plus aria-hidden="true" />Toevoegen</button></div>
    </form>
    {removed && <div role="status" className="card row"><span>Taak verwijderd.</span><button className="text-button" onClick={() => { setTasks(current => current.some(task => task.id === removed.id) ? current : [...current, removed]); setRemoved(null); }}>Ongedaan maken</button></div>}
    <div className="daily-task-groups">{groups.map(group => <section className="card task-panel" key={group.title}><div className="card-heading"><h2>{group.title}</h2><small>{tasks.filter(group.filter).length}</small></div>
      {tasks.filter(group.filter).map(task => <div className="daily-task" key={task.id}>
        <label><input type="checkbox" checked={task.done} onChange={event => setTasks(current => current.map(item => item.id === task.id ? { ...item, done: event.target.checked } : item))} /><span className={task.done ? 'task-complete' : ''}>{task.title}{task.due && <small>{task.due < today && !task.done ? 'Te laat · ' : ''}{task.due.split('-').reverse().join('-')}</small>}</span></label>
        <button aria-label={'Taak bewerken: ' + task.title} onClick={() => setEditing({ ...task })}><Pencil /></button>
        <button aria-label={'Taak verwijderen: ' + task.title} onClick={() => { setTasks(current => current.filter(item => item.id !== task.id)); setRemoved(task); }}><Trash2 /></button>
      </div>)}
      {!tasks.some(group.filter) && <p className="task-empty">{group.title === 'Vandaag' ? 'Niets gepland voor vandaag.' : group.title === 'Afgerond' ? 'Hier komen je afgeronde taken.' : 'Geen overige taken.'}</p>}
    </section>)}</div>
    {editing && <div className="overlay"><section className="card dialog" role="dialog" aria-modal="true" aria-label="Taak bewerken"><div className="card-heading"><h2>Taak bewerken</h2><button aria-label="Sluiten" onClick={() => setEditing(null)}><X /></button></div><form className="form-grid" onSubmit={event => { event.preventDefault(); if (!editing.title.trim()) return; setTasks(current => current.map(task => task.id === editing.id ? { ...editing, title: editing.title.trim() } : task)); setEditing(null); }}><label>Taak<input required autoFocus value={editing.title} onChange={event => setEditing({ ...editing, title: event.target.value })} /></label><label>Datum<LocalInput kind="date" value={editing.due || ''} onChange={due => setEditing({ ...editing, due: due || undefined })} /></label><button className="primary"><Check />Opslaan</button></form></section></div>}
  </div>;
}
