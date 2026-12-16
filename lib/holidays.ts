export type Holiday = { day: string; title: string };

// Gregorian Easter (Meeus/Jones/Butcher). Dates use UTC to avoid DST shifts.
export function dutchHolidays(year: number): Holiday[] {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = (h + l - 7 * m + 114) % 31 + 1;
  const easter = (offset: number) => new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10);
  const kingsDay = new Date(Date.UTC(year, 3, 27)).getUTCDay() === 0 ? 26 : 27;
  return [
    { day: `${year}-01-01`, title: 'Nieuwjaarsdag' },
    { day: easter(-2), title: 'Goede Vrijdag' },
    { day: easter(0), title: 'Eerste paasdag' },
    { day: easter(1), title: 'Tweede paasdag' },
    { day: `${year}-04-${kingsDay}`, title: 'Koningsdag' },
    { day: `${year}-05-05`, title: 'Bevrijdingsdag' },
    { day: easter(39), title: 'Hemelvaartsdag' },
    { day: easter(49), title: 'Eerste pinksterdag' },
    { day: easter(50), title: 'Tweede pinksterdag' },
    { day: `${year}-12-25`, title: 'Eerste kerstdag' },
    { day: `${year}-12-26`, title: 'Tweede kerstdag' },
  ].sort((a, b) => a.day.localeCompare(b.day));
}
