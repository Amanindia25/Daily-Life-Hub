import { fromKey, type DateKey } from '../../../utils/date';
import type { AgeResult } from '../calculator.types';

/** Full breakdown of the time between two dates. */
export interface AgeDetails extends AgeResult {
  /** the "from" date was after the "to" date, so they were swapped */
  swapped: boolean;
  totalWeeks: number;
  totalMonths: number;
  totalHours: number;
  /** weekday of the earlier date, e.g. "Monday" */
  bornOn: string;
}

/** Countdown to the next anniversary of a date. */
export interface NextBirthday {
  daysLeft: number;
  months: number;
  days: number;
  weekday: string;
  /** age on that birthday */
  turning: number;
}

const DAY_MS = 86400000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const utc = (d: Date): number => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (a: Date, b: Date): number => Math.round((utc(b) - utc(a)) / DAY_MS);

/** `date` plus n months, clamping the day (Jan 31 + 1 month = Feb 28/29). */
function addMonths(date: Date, n: number): Date {
  const y = date.getFullYear();
  const m = date.getMonth() + n;
  const lastDay = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(date.getDate(), lastDay));
}

/** Whole months between from and to (from <= to), then the leftover days. */
function diffMonthsDays(from: Date, to: Date): { months: number; days: number } {
  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (addMonths(from, months) > to) months -= 1;
  return { months, days: daysBetween(addMonths(from, months), to) };
}

/** Difference between two "YYYY-MM-DD" keys as years / months / days plus totals. */
export function calculateAge(fromKeyStr: DateKey, toKeyStr: DateKey): AgeDetails {
  let from = fromKey(fromKeyStr);
  let to = fromKey(toKeyStr);
  const swapped = from > to;
  if (swapped) [from, to] = [to, from];

  const { months: totalMonths, days } = diffMonthsDays(from, to);
  const totalDays = daysBetween(from, to);

  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days,
    swapped,
    totalDays,
    totalWeeks: Math.floor(totalDays / 7),
    totalMonths,
    totalHours: totalDays * 24,
    bornOn: WEEKDAYS[from.getDay()],
  };
}

/** Days and months until the next anniversary of `birthKey`, counted from today. */
export function nextBirthday(birthKey: DateKey): NextBirthday {
  const birth = fromKey(birthKey);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
  if (next < today) next = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());

  const { months, days } = diffMonthsDays(today, next);
  return { daysLeft: daysBetween(today, next), months, days, weekday: WEEKDAYS[next.getDay()], turning: next.getFullYear() - birth.getFullYear() };
}
