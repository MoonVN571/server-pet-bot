import { dayOf, VIETNAM_OFFSET } from './calendar.ts';

/** The first day of each lunar new year in Vietnam. Add the next ones before 2033. */
const TET_DAYS = ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03', '2031-01-23', '2032-02-11'].map((date) => {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return dayOf(Date.UTC(y, m - 1, d) - VIETNAM_OFFSET);
});

/** From the Kitchen Gods' day, a week before, to the seventh day of the new year. */
const BEFORE = 7;
const AFTER = 6;
/** Lucky money is given on the first three days. */
const LUCKY_MONEY_DAYS = 3;

/** Days from the new year, negative before it; null outside the season. */
export function tetDayAt(now: number): number | null {
  const today = dayOf(now);
  for (const tet of TET_DAYS) if (today >= tet - BEFORE && today <= tet + AFTER) return today - tet;
  return null;
}

export const isTet = (now: number) => tetDayAt(now) !== null;

export function luckyMoneyDayAt(now: number): boolean {
  const day = tetDayAt(now);
  return day !== null && day >= 0 && day < LUCKY_MONEY_DAYS;
}

/** Coins in a red envelope, by chance: mostly small, sometimes 888. */
const ENVELOPES = [[20, 40], [50, 30], [100, 20], [200, 8], [888, 2]] as const;

/** `roll` is a number from 0 to 1. */
export function envelope(roll: number): number {
  let left = roll * 100;
  for (const [coins, weight] of ENVELOPES) if ((left -= weight) < 0) return coins;
  return ENVELOPES[0][0];
}
