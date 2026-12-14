import { defaults } from './calendar.ts';
import type { OnboardingState, Workspace } from './workspace.ts';

export function initialOnboarding(data: Workspace): OnboardingState {
  const existing = data.events.length > 0 || data.tasks.length > 0 ||
    data.calendars.some(item => !defaults.some(defaultItem => defaultItem.id === item.id));
  return { version: 1, status: existing ? 'completed' : 'active', step: 0, dismissed: existing };
}

export function onboardingProgress(data: Workspace) {
  const state = data.preferences.onboarding;
  return {
    event: !!state?.eventDone || data.events.some(event => !event.source && !event.feedId),
    school: !!state?.schoolDone || data.events.some(event => !!event.feedId || event.source === 'Magister · ICS'),
    share: !!state?.shareDone,
  };
}

// Selecting an existing calendar is idempotent, including on a restarted tour.
export function configureCalendar(data: Workspace, id: string, title: string, color: string) {
  if (!data.calendars.some(item => item.id === id)) return data.calendars;
  return data.calendars.map(item => item.id === id ? { ...item, title: title.trim() || item.title, color, background: color + '24', visible: true } : item);
}
