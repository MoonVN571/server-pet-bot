// Pure game rules: no Discord, no database, and the current time is always passed in.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const VN_OFFSET = 7 * HOUR; // Asia/Ho_Chi_Minh has no daylight saving time
const WAKE_HOUR = 6;

const LOW = 25;
const START_STATS = 80;
const RETURN_STATS = 40;
const MAX_NAME_LENGTH = 20;

export const STAGES = [
  { name: 'Trứng', emoji: '🥚', xp: 0 },
  { name: 'Bé', emoji: '🐣', xp: 100 },
  { name: 'Choai', emoji: '🐥', xp: 500 },
  { name: 'Trưởng thành', emoji: '🦊', xp: 2_000 },
  { name: 'Huyền thoại', emoji: '🐉', xp: 10_000 },
] as const;
export type Stage = (typeof STAGES)[number];

export const ACTIONS = {
  chat: { fullness: 1, happiness: 0, xp: 1, cooldown: MINUTE },
  feed: { fullness: 15, happiness: 0, xp: 5, cooldown: HOUR },
  stroke: { fullness: 0, happiness: 10, xp: 3, cooldown: 30 * MINUTE },
} as const;
export type Action = keyof typeof ACTIONS;

export type PetState = 'ranAway' | 'hungry' | 'sulking' | 'asleep' | 'normal';

export interface Stats {
  fullness: number;
  happiness: number;
  xp: number;
  ranAway: boolean;
  /** Distinct members who asked the pet to come back since it ran away. */
  coaxers: string[];
  updatedAt: number;
}

export function newStats(now: number): Stats {
  return { fullness: START_STATS, happiness: START_STATS, xp: 0, ranAway: false, coaxers: [], updatedAt: now };
}

const timeOfDay = (t: number) => (t + VN_OFFSET) % DAY;
export const isAsleep = (t: number) => timeOfDay(t) < WAKE_HOUR * HOUR;
const clamp = (n: number) => Math.min(100, Math.max(0, n));

/** Applies the decay between `stats.updatedAt` and `now`, stopping when the pet runs away. */
export function advance(stats: Stats, now: number): Stats {
  const next = { ...stats, updatedAt: Math.max(now, stats.updatedAt) };
  let t = stats.updatedAt;
  while (t < now && !next.ranAway) {
    const asleep = isAsleep(t);
    const boundary = t - timeOfDay(t) + (asleep ? WAKE_HOUR * HOUR : DAY);
    const fullnessRate = asleep ? 0 : 4 / HOUR;
    const happinessRate = (asleep ? 1.5 : 3) / HOUR;

    let end = Math.min(now, boundary);
    const starvesAt = fullnessRate > 0 ? t + next.fullness / fullnessRate : Infinity;
    if (starvesAt <= end) {
      end = starvesAt;
      next.ranAway = true;
    }
    next.fullness = next.ranAway ? 0 : clamp(next.fullness - fullnessRate * (end - t));
    next.happiness = clamp(next.happiness - happinessRate * (end - t));
    t = end;
  }
  return next;
}

/** Expects stats already advanced to `now`. */
export function stateOf(stats: Stats, now: number): PetState {
  if (stats.ranAway) return 'ranAway';
  if (stats.fullness < LOW) return 'hungry';
  if (stats.happiness < LOW) return 'sulking';
  return isAsleep(now) ? 'asleep' : 'normal';
}

export function stageOf(xp: number): Stage {
  return STAGES.findLast((stage) => xp >= stage.xp) ?? STAGES[0];
}

export function nextStage(xp: number): Stage | undefined {
  return STAGES.find((stage) => xp < stage.xp);
}

export type Refusal = 'ranAway' | 'sulking';

/** Why the pet rejects an action, or null when it accepts. */
export function refusalFor(stats: Stats, action: Action): Refusal | null {
  if (stats.ranAway) return 'ranAway';
  if (action === 'feed' && stats.happiness < LOW) return 'sulking';
  return null;
}

export function applyAction(stats: Stats, action: Action): Stats {
  const effect = ACTIONS[action];
  return {
    ...stats,
    fullness: clamp(stats.fullness + effect.fullness),
    happiness: clamp(stats.happiness + effect.happiness),
    xp: stats.xp + effect.xp,
  };
}

/** Registers a coaxer; the pet returns once enough distinct members have asked. */
export function coax(stats: Stats, userId: string, needed: number): Stats {
  const coaxers = [...new Set([...stats.coaxers, userId])];
  if (coaxers.length < needed) return { ...stats, coaxers };
  return { ...stats, ranAway: false, coaxers: [], fullness: RETURN_STATS, happiness: RETURN_STATS };
}

/** Returns the cleaned name, or null when it is not 1-20 characters long. */
export function parseName(input: string): string | null {
  const name = input.normalize('NFC').replace(/[\s\p{C}]+/gu, ' ').trim();
  const length = [...name].length;
  return length >= 1 && length <= MAX_NAME_LENGTH ? name : null;
}

const CHANNEL_SUFFIX: Record<PetState, string> = {
  ranAway: 'bỏ-nhà-đi',
  hungry: 'đói-quá',
  sulking: 'đang-dỗi',
  asleep: 'đang-ngủ',
  normal: 'đang-chơi',
};

export function channelNameFor(petName: string, state: PetState): string {
  const slug = petName.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return `${slug || 'pet'}-${CHANNEL_SUFFIX[state]}`;
}
