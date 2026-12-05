const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Local date key, "YYYY-MM-DD". */
export type DateKey = string;

// Dates are stored as local "YYYY-MM-DD" keys so string comparison works for sorting/filtering.
export function toKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayKey = (): DateKey => toKey(new Date());

function offsetKey(days: number): DateKey {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toKey(d);
}

export function formatDate(key: DateKey | null | undefined): string {
  if (!key) return '';
  if (key === todayKey()) return 'Today';
  if (key === offsetKey(1)) return 'Tomorrow';
  if (key === offsetKey(-1)) return 'Yesterday';
  const d = fromKey(key);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}${sameYear ? '' : ` ${d.getFullYear()}`}`;
}

export function formatLongToday(): string {
  const d = new Date();
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// Always includes the year, e.g. "Sat, 1 Jan 2000" (used for birth dates).
export function formatFullDate(key: DateKey | null | undefined): string {
  if (!key) return '';
  const d = fromKey(key);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export interface FormattedTime {
  /** "hh:mm" (12-hour) */
  time: string;
  period: 'AM' | 'PM';
}

/** 24h hour/minute -> { time: "hh:mm", period: "AM" | "PM" } */
export function formatTime(hour: number, minute: number): FormattedTime {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return { time: `${String(h12).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, period: hour < 12 ? 'AM' : 'PM' };
}
