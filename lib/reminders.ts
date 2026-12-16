import { amsterdamNow } from './daily.ts';
import { minutes, type Event } from './calendar.ts';

export function dueReminders(events: Event[], lead: number, now = new Date()) {
  const local = amsterdamNow(now);
  const minute = (day: string, clock: string) => Date.parse(day + 'T00:00:00Z') / 60000 + minutes(clock);
  const current = minute(local.day, local.time);
  return events.filter(event => {
    const due = minute(event.day, event.start) - lead;
    return due <= current && due > current - 3 && minute(event.day, event.start) > current;
  }).map(event => ({ ...event, reminderKey: `${event.id}:${event.day}:${event.start}:${lead}` }));
}

export function validPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password &&
      (url.hostname === 'fcm.googleapis.com' || url.hostname === 'updates.push.services.mozilla.com' ||
        url.hostname.endsWith('.push.apple.com') || url.hostname.endsWith('.notify.windows.com') || url.hostname.endsWith('.push.services.mozilla.com'));
  } catch { return false; }
}
