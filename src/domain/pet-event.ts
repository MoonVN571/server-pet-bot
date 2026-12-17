import { MINUTE } from './calendar.ts';
import type { Effect } from './pet.ts';

/** Adding an event means adding a row here and its texts in every language file. */
export const PET_EVENTS = {
  brokenVase: { helpers: 2, reward: { fullness: 0, happiness: 15, xp: 15 } },
  lostCoin: { helpers: 1, reward: { fullness: 20, happiness: 5, xp: 10 } },
  angryCat: { helpers: 3, reward: { fullness: 0, happiness: 25, xp: 25 } },
  suddenRain: { helpers: 2, reward: { fullness: 5, happiness: 15, xp: 15 } },
  foodTruck: { helpers: 2, reward: { fullness: 30, happiness: 5, xp: 10 } },
} as const satisfies Record<string, { helpers: number; reward: Effect }>;

export type PetEventId = keyof typeof PET_EVENTS;
export const PET_EVENT_IDS = Object.keys(PET_EVENTS) as PetEventId[];

export const EVENT_DURATION = 5 * MINUTE;
export const EVENT_HELPER_XP = 5;
export const EVENT_HELPER_COINS = 15;
/** The chance that a finished event leaves an item behind. */
export const EVENT_DROP_CHANCE = 0.15;
export const EVENT_PENALTY: Effect = { fullness: 0, happiness: -10, xp: 0 };

export interface ActiveEvent {
  id: PetEventId;
  startedAt: number;
  /** The pet in the story, named when the event started. */
  starName: string;
  /** Null when helpers are unlimited: in personal mode everyone helps their own pet. */
  goal: number | null;
  helpers: string[];
  messageId: string | null;
}
