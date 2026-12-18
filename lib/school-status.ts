import { key, minutes, type Event } from './calendar.ts';

export function schoolStatus(events: Event[], day: string, now: Date) {
  const lessons = events.filter(e => e.day === day && e.calendar === 'school')
    .sort((a,b) => a.start.localeCompare(b.start));
  const today = key(now);
  const clock = now.getHours()*60+now.getMinutes();
  const current = day===today ? lessons.find(e=>minutes(e.start)<=clock && clock<minutes(e.end)) : undefined;
  const upcoming = day<today ? undefined : lessons.find(e=>day>today || minutes(e.start)>clock);
  if(current)return {label:'Nu',item:current,next:upcoming};
  if(upcoming)return {label:upcoming===lessons[0]?'Eerste les':'Volgende les',item:upcoming};
  return {label:!lessons.length?'Geen lessen':day===today?'Klaar voor vandaag':'Schooldag afgelopen'};
}
