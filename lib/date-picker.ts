import { add, changeMonth, date, key, monday, monthStart } from './calendar.ts';

export function calendarDays(value: string) {
  const first = monthStart(value);
  const start = monday(first);
  const last = add(changeMonth(first, 1), -1);
  const count = Math.ceil((Math.round((+date(last) - +date(start)) / 86400000) + 1) / 7) * 7;
  return Array.from({ length: count }, (_, index) => add(start, index));
}

export function shiftDateMonth(value: string, amount: number) {
  const first = changeMonth(value, amount);
  const last = date(add(changeMonth(first, 1), -1)).getDate();
  const target = date(first);
  target.setDate(Math.min(date(value).getDate(), last));
  return key(target);
}

export function moveDate(value: string, button: string, shift = false) {
  if (button === 'ArrowLeft') return add(value, -1);
  if (button === 'ArrowRight') return add(value, 1);
  if (button === 'ArrowUp') return add(value, -7);
  if (button === 'ArrowDown') return add(value, 7);
  if (button === 'Home') return monday(value);
  if (button === 'End') return add(monday(value), 6);
  if (button === 'PageUp') return shiftDateMonth(value, shift ? -12 : -1);
  if (button === 'PageDown') return shiftDateMonth(value, shift ? 12 : 1);
  return null;
}
