export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const VIETNAM_OFFSET = 7 * HOUR; // Asia/Ho_Chi_Minh has no daylight saving time
const WAKE_HOUR = 6;

const timeOfDay = (t: number) => (t + VIETNAM_OFFSET) % DAY;

export const isAsleepAt = (t: number) => timeOfDay(t) < WAKE_HOUR * HOUR;

/** The next moment the pet falls asleep or wakes up, strictly after `t`. */
export const nextSleepBoundary = (t: number) => t - timeOfDay(t) + (isAsleepAt(t) ? WAKE_HOUR * HOUR : DAY);


/** The calendar day in Vietnam, as a running number. */
export const dayOf = (t: number) => Math.floor((t + VIETNAM_OFFSET) / DAY);

export const nextMidnight = (t: number) => t - timeOfDay(t) + DAY;
export const startOfDay = (t: number) => t - timeOfDay(t);

/** The date in Vietnam: year, month from 0 and day of the month. */
export function dateOf(t: number) {
  const date = new Date(t + VIETNAM_OFFSET);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

/** A running number for the calendar month in Vietnam. */
export const monthOf = (t: number) => { const { year, month } = dateOf(t); return year * 12 + month; };

/** The start of the day that is `months` calendar months after `from`; the 31st becomes the last day of a shorter month. */
export function addMonths(from: number, months: number): number {
  const { year, month, day } = dateOf(from);
  const [y, m] = [Math.floor((year * 12 + month + months) / 12), (year * 12 + month + months) % 12];
  return Date.UTC(y, m, Math.min(day, daysInMonth(y, m))) - VIETNAM_OFFSET;
}

/** Whole calendar months from `from` to `to`: 15 March to 15 April is one. */
export function monthsBetween(from: number, to: number): number {
  let months = monthOf(to) - monthOf(from);
  while (months > 0 && addMonths(from, months) > startOfDay(to)) months--;
  return Math.max(0, months);
}
