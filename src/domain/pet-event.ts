import { MINUTE } from './calendar.ts';
import type { Effect } from './pet.ts';

/** Adding an event means adding a row here, its icon and its texts in every language file. */
export const PET_EVENTS = {
  brokenVase: { helpers: 2, reward: { fullness: 0, happiness: 15, xp: 15 } },
  lostCoin: { helpers: 1, reward: { fullness: 20, happiness: 5, xp: 10 } },
  angryCat: { helpers: 3, reward: { fullness: 0, happiness: 25, xp: 25 } },
  suddenRain: { helpers: 2, reward: { fullness: 5, happiness: 15, xp: 15 } },
  foodTruck: { helpers: 2, reward: { fullness: 30, happiness: 5, xp: 10 } },
  lionDance: { helpers: 3, reward: { fullness: 10, happiness: 30, xp: 30 }, season: 'tet' },
} as const satisfies Record<string, { helpers: number; reward: Effect; season?: 'tet' }>;

export type PetEventId = keyof typeof PET_EVENTS;
export const PET_EVENT_IDS = Object.keys(PET_EVENTS) as PetEventId[];
/** Seasonal events happen only in their season, and then half of the time. */
export const eventsFor = (tet: boolean): PetEventId[] => PET_EVENT_IDS.filter((id) => !('season' in PET_EVENTS[id]) || tet);

export const EVENT_DURATION = 5 * MINUTE;
export const EVENT_HELPER_XP = 5;
export const EVENT_HELPER_COINS = 15;
/** The chance that a finished event leaves an item behind. */
export const EVENT_DROP_CHANCE = 0.15;
export const EVENT_PENALTY: Effect = { fullness: 0, happiness: -10, xp: 0 };

/** Something that happened to a pet and needs help. */
export interface ActiveEvent {
  id: PetEventId;
  startedAt: number;
  goal: number;
  helpers: string[];
}

export const isEventOver = (event: ActiveEvent, now: number) => now >= event.startedAt + EVENT_DURATION;
