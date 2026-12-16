import { add, key, minutes, time } from './calendar.ts';

export function futureStart(day: string, start: string, now: Date): string | null {
  const today = key(now);
  if (day < today) return null;
  if (day > today) return start;
  const next = Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 15) * 15;
  return next >= 1440 ? null : time(Math.max(minutes(start), next));
}

export function appointmentDefault(day: string, now: Date) {
  day = day < key(now) ? key(now) : day;
  let start = futureStart(day, '09:00', now);
  if (!start || minutes(start) >= 1380) { day = add(day, 1); start = '09:00'; }
  return { day, start, end: time(minutes(start) + 60) };
}

export function amsterdamNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const value = (type: string) => parts.find(part => part.type === type)!.value;
  return { day: `${value('year')}-${value('month')}-${value('day')}`, time: `${value('hour')}:${value('minute')}` };
}
