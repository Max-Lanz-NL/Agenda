import ICAL from 'ical.js';
import type { Event } from './calendar';

export function parseFeed(raw: string, feedId: string, calendar: string): Event[] {
  const component = new ICAL.Component(ICAL.parse(raw));
  if (component.name !== 'vcalendar') throw new Error('Invalid calendar');
  for (const zone of component.getAllSubcomponents('vtimezone')) {
    const tzid = zone.getFirstPropertyValue('tzid');
    if (typeof tzid === 'string') ICAL.TimezoneService.register(new ICAL.Timezone({ component: zone }), tzid);
  }
  const items = component.getAllSubcomponents('vevent');
  const result = items.flatMap(item => {
    const event = new ICAL.Event(item);
    if (!event.uid || !event.startDate || !event.endDate || event.startDate.isDate || event.isRecurring() || event.isRecurrenceException()) return [];
    if (String(item.getFirstPropertyValue('status')).toUpperCase() === 'CANCELLED') return [];
    const start = event.startDate.toJSDate(), end = event.endDate.toJSDate();
    const parts = (at: Date) => {
      const values = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(at).map(part => [part.type, part.value]));
      return { day: values.year + '-' + values.month + '-' + values.day, time: values.hour + ':' + values.minute };
    };
    const localParts = (at: ICAL.Time) => ({
      day: [at.year, String(at.month).padStart(2, '0'), String(at.day).padStart(2, '0')].join('-'),
      time: String(at.hour).padStart(2, '0') + ':' + String(at.minute).padStart(2, '0'),
    });
    const from = event.startDate.zone.tzid === 'floating' ? localParts(event.startDate) : parts(start);
    const to = event.endDate.zone.tzid === 'floating' ? localParts(event.endDate) : parts(end);
    if (+end <= +start || from.day !== to.day) return [];
    return [{
      id: 'feed:' + feedId + ':' + event.uid, feedId, title: event.summary || 'Les', calendar,
      day: from.day, start: from.time, end: to.time, location: event.location, note: event.description,
      source: 'Magister · ICS', original: item.toString(),
    }];
  });
  if (items.length && !result.length && items.some(item => String(item.getFirstPropertyValue('status')).toUpperCase() !== 'CANCELLED')) throw new Error('Unsupported calendar');
  return [...new Map(result.map(event => [event.id, event])).values()];
}
