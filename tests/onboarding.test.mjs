import assert from 'node:assert/strict';
import test from 'node:test';
import { configureCalendar, initialOnboarding, onboardingProgress } from '../lib/onboarding.ts';
import { emptyWorkspace, workspace, WorkspaceSync } from '../lib/workspace.ts';

test('new accounts start at welcome, populated accounts keep their existing workflow', () => {
  assert.equal(initialOnboarding(emptyWorkspace()).status, 'active');
  const data = emptyWorkspace();
  data.tasks.push({ id: 'existing', title: 'Bewaren', done: false });
  assert.deepEqual(initialOnboarding(data), { version: 1, status: 'completed', step: 0, dismissed: true });
  assert.equal(data.tasks.length, 1);
});
test('restarting or repeating calendar configuration never adds duplicate calendars', () => {
  const data = emptyWorkspace();
  const original = structuredClone(data);
  for (let i = 0; i < 3; i++) data.calendars = configureCalendar(data, 'personal', 'Mijn agenda', '#2457ff');
  assert.equal(data.calendars.length, original.calendars.length);
  assert.equal(data.calendars.filter(item => item.id === 'personal').length, 1);
  assert.deepEqual(data.calendars.filter(item => item.id !== 'personal'), original.calendars.filter(item => item.id !== 'personal'));
});
test('imported lessons do not count as a personal appointment and saved progress survives deletion', () => {
  const data = emptyWorkspace();
  data.events.push({ id: 'ics:lesson', title: 'Les', day: '2026-12-14', start: '10:00', end: '11:00', calendar: 'school', source: 'Magister · ICS' });
  assert.deepEqual(onboardingProgress(data), { event: false, school: true, share: false });
  data.preferences.onboarding = { version: 1, status: 'completed', step: 5, eventDone: true, shareDone: true };
  assert.deepEqual(onboardingProgress(data), { event: true, school: true, share: true });
});
test('progress and skip choice survive a fresh device without changing agenda data', async () => {
  const data = emptyWorkspace();
  let saved = null;
  const store = { read: async () => structuredClone(saved), write: async (data, revision) => (saved = { data: structuredClone(data), revision: revision + 1 }) };
  const first = new WorkspaceSync({ data, base: null }, store, () => {}, () => {});
  await first.sync();
  first.change(current => ({ ...current, preferences: { ...current.preferences, onboarding: { version: 1, status: 'skipped', step: 3 } } }));
  await first.sync();
  const second = new WorkspaceSync({ data: emptyWorkspace(), base: null }, store, () => {}, () => {});
  await second.sync();
  assert.deepEqual(second.data.preferences.onboarding, { version: 1, status: 'skipped', step: 3 });
  assert.deepEqual(second.data.events, data.events);
  assert.deepEqual(second.data.calendars, data.calendars);
  assert.deepEqual(workspace(JSON.parse(JSON.stringify(second.data))), second.data);
  first.stop(); second.stop();
});
