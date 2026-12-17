export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const VIETNAM_OFFSET = 7 * HOUR; // Asia/Ho_Chi_Minh has no daylight saving time
const WAKE_HOUR = 6;

const timeOfDay = (t: number) => (t + VIETNAM_OFFSET) % DAY;

export const isAsleepAt = (t: number) => timeOfDay(t) < WAKE_HOUR * HOUR;

/** The next moment the pet falls asleep or wakes up, strictly after `t`. */
export const nextSleepBoundary = (t: number) => t - timeOfDay(t) + (isAsleepAt(t) ? WAKE_HOUR * HOUR : DAY);

/** Hours during which the pet may speak up on its own. */
export const isSocialHour = (t: number) => timeOfDay(t) >= 8 * HOUR && timeOfDay(t) < 22 * HOUR;

/** The calendar day in Vietnam, as a running number. */
export const dayOf = (t: number) => Math.floor((t + VIETNAM_OFFSET) / DAY);

export const nextMidnight = (t: number) => t - timeOfDay(t) + DAY;
