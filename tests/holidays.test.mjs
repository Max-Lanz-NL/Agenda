import assert from 'node:assert/strict';
import test from 'node:test';
import { dutchHolidays } from '../lib/holidays.ts';
import { emptyWorkspace, workspace, mergeWorkspace } from '../lib/workspace.ts';

test('Dutch official holidays match the 2026 and 2027 government calendar', () => {
  assert.deepEqual(dutchHolidays(2026).map(item => item.day), [
    '2026-01-01', '2026-04-03', '2026-04-05', '2026-04-06', '2026-04-27', '2026-05-05',
    '2026-05-14', '2026-05-24', '2026-05-25', '2026-12-25', '2026-12-26',
  ]);
  assert.deepEqual(dutchHolidays(2027).map(item => item.day), [
    '2027-01-01', '2027-03-26', '2027-03-28', '2027-03-29', '2027-04-27', '2027-05-05',
    '2027-05-06', '2027-05-16', '2027-05-17', '2027-12-25', '2027-12-26',
  ]);
});

test('Kings Day moves to Saturday when April 27 is a Sunday', () => {
  assert.equal(dutchHolidays(2025).find(item => item.title === 'Koningsdag').day, '2025-04-26');
});

test('coinciding holidays remain visible and the setting syncs without creating busy events', () => {
  assert.equal(dutchHolidays(2016).filter(item => item.day === '2016-05-05').length, 2);
  const before = emptyWorkspace();
  const after = workspace({ ...before, preferences: { ...before.preferences, holidays: true } });
  assert.equal(mergeWorkspace(before, after, before).data.preferences.holidays, true);
  assert.deepEqual(after.events, []);
  assert.equal(workspace(before).preferences.holidays, undefined);
});
