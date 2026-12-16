import assert from 'node:assert/strict';
import test from 'node:test';
import { displayDate, parseDate, parseTime } from '../lib/input-format.ts';

test('Dutch date entry round-trips ISO dates and rejects impossible dates', () => {
  assert.equal(displayDate('2026-12-14'), '14-12-2026');
  assert.equal(parseDate('14-12-2026'), '2026-12-14');
  assert.equal(parseDate('29-02-2028'), '2028-02-29');
  for (const value of ['29-02-2026', '31-04-2026', '00-12-2026', '14-13-2026', '14-12-0000', '12/14/2026', '14-12', '']) assert.equal(parseDate(value), '');
});

test('time entry accepts only complete 24-hour times', () => {
  for (const value of ['00:00', '15:00', '23:59']) assert.equal(parseTime(value), value);
  for (const value of ['24:00', '12:60', '03:00 PM', '9:00', '15:', '']) assert.equal(parseTime(value), '');
});
