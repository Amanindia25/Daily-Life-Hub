const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Dates are stored as local "YYYY-MM-DD" keys so string comparison works for sorting/filtering.
export function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayKey = () => toKey(new Date());

function offsetKey(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toKey(d);
}

export function formatDate(key) {
  if (!key) return '';
  if (key === todayKey()) return 'Today';
  if (key === offsetKey(1)) return 'Tomorrow';
  if (key === offsetKey(-1)) return 'Yesterday';
  const d = fromKey(key);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}${sameYear ? '' : ` ${d.getFullYear()}`}`;
}

export function formatLongToday() {
  const d = new Date();
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// Always includes the year, e.g. "Sat, 1 Jan 2000" (used for birth dates).
export function formatFullDate(key) {
  if (!key) return '';
  const d = fromKey(key);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** 24h hour/minute -> { time: "hh:mm", period: "AM" | "PM" } */
export function formatTime(hour, minute) {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return { time: `${String(h12).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, period: hour < 12 ? 'AM' : 'PM' };
}
