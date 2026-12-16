import assert from 'node:assert/strict';
import test from 'node:test';
import { calendarDays, moveDate, shiftDateMonth } from '../lib/date-picker.ts';

test('calendar starts on Monday and includes adjacent month days in full weeks', () => {
  const december = calendarDays('2026-12-15');
  assert.equal(december[0], '2026-11-30');
  assert.equal(december.at(-1), '2027-01-03');
  assert.equal(december.length, 35);
  const february = calendarDays('2028-02-01');
  assert.ok(february.includes('2028-02-29'));
  assert.equal(february.length % 7, 0);
});

test('month shortcuts preserve the day and clamp to the last day of shorter months', () => {
  assert.equal(shiftDateMonth('2026-01-31', 1), '2026-02-28');
  assert.equal(shiftDateMonth('2028-01-31', 1), '2028-02-29');
  assert.equal(shiftDateMonth('2026-12-15', 1), '2027-01-15');
  assert.equal(shiftDateMonth('2028-02-29', -12), '2027-02-28');
});

test('keyboard navigation crosses weeks, months and years correctly', () => {
  assert.equal(moveDate('2026-12-31', 'ArrowRight'), '2027-01-01');
  assert.equal(moveDate('2027-01-01', 'ArrowLeft'), '2026-12-31');
  assert.equal(moveDate('2026-12-15', 'ArrowUp'), '2026-12-08');
  assert.equal(moveDate('2026-12-15', 'ArrowDown'), '2026-12-22');
  assert.equal(moveDate('2026-12-15', 'Home'), '2026-12-14');
  assert.equal(moveDate('2026-12-15', 'End'), '2026-12-20');
  assert.equal(moveDate('2026-01-31', 'PageDown'), '2026-02-28');
  assert.equal(moveDate('2028-02-29', 'PageUp', true), '2027-02-28');
  assert.equal(moveDate('2026-12-15', 'Escape'), null);
});
