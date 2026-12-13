import type { CalendarSettings, Event } from './calendar';

export type Workspace = {
  events: Event[];
  calendars: CalendarSettings[];
  preferences: { group: boolean; dark: boolean; displayName?: string };
  tasks: { title: string; done: boolean }[];
};

export function isWorkspace(value: unknown): value is Workspace {
  const row = value as Workspace | null;
  return !!row && Array.isArray(row.events) && row.events.every(event =>
    typeof event?.id === 'string' && typeof event.title === 'string' && typeof event.day === 'string' &&
    typeof event.start === 'string' && typeof event.end === 'string' && typeof event.calendar === 'string') &&
    Array.isArray(row.calendars) && row.calendars.every(calendar => typeof calendar?.id === 'string' &&
      typeof calendar.title === 'string' && typeof calendar.color === 'string' && typeof calendar.visible === 'boolean') &&
    !!row.preferences && typeof row.preferences.dark === 'boolean' && typeof row.preferences.group === 'boolean' &&
    Array.isArray(row.tasks) && row.tasks.every(task => typeof task?.title === 'string' && typeof task.done === 'boolean');
}
