'use client';

import { add, format, key, minutes, type Event } from '../lib/calendar';

export function DayStatus({ events, day, now, show }: { events: Event[]; day: string; now: Date | null; show: (event: Event) => void }) {
  if (!now) return null;
  const today = key(now), clock = now.getHours() * 60 + now.getMinutes();
  const lessons = events.filter(event => event.calendar === 'school' && event.day === day).sort((a, b) => a.start.localeCompare(b.start));
  const current = day === today ? lessons.find(event => minutes(event.start) <= clock && clock < minutes(event.end)) : undefined;
  const next = lessons.find(event => day !== today || minutes(event.start) > clock);
  const tomorrow = events.filter(event => event.day === add(today, 1)).sort((a, b) => a.start.localeCompare(b.start))[0];
  const item = current || next;
  const label = current ? 'Nu' : next ? day === today && lessons.some(event => minutes(event.end) <= clock) ? 'Tussenuur · hierna' : 'Eerste les' : day === today ? 'Klaar voor vandaag' : 'Geen lessen';
  return <section className="day-status" aria-label="Je schooldag"><small>{label}</small>{item ? <button onClick={() => show(item)}><strong>{item.title.replace(/^\d+\s+/, '')}</strong><span>{item.start}–{item.end}{item.location && ' · Lokaal ' + item.location}</span>{current && next && <small>Hierna {next.start} · {next.title.replace(/^\d+\s+/, '')}{next.location && ' · ' + next.location}</small>}</button> : <p>{tomorrow && day === today ? `Morgen ${tomorrow.start} · ${tomorrow.calendar === 'school' ? 'School' : tomorrow.title}` : day === today ? 'Je hebt vandaag geen lessen meer.' : format(day, { weekday: 'long', day: 'numeric', month: 'long' })}</p>}</section>;
}
