/** The village gate the pet guards. Every part can be improved with coins. */
export const HOME_PARTS = ['roof', 'pillars', 'yard', 'lanterns', 'bowl'] as const;
export type HomePart = (typeof HOME_PARTS)[number];
export const isHomePart = (value: string | undefined): value is HomePart => HOME_PARTS.includes(value as HomePart);

export interface PartProgress {
  level: number;
  /** Coins already paid towards the next level. */
  paid: number;
}
export type Home = Record<HomePart, PartProgress>;

const COSTS = [100, 300, 800] as const;
export const MAX_LEVEL = COSTS.length;
/** A whole server earns more than two people. */
const SERVER_FACTOR = 3;

export const newHome = (): Home =>
  Object.fromEntries(HOME_PARTS.map((part) => [part, { level: 0, paid: 0 }])) as Home;

/** The price of the next level, or null at the highest one. */
export const nextLevelCost = (level: number, forServer: boolean): number | null =>
  COSTS[level] === undefined ? null : COSTS[level] * (forServer ? SERVER_FACTOR : 1);

/** What one level of each part adds. */
export const PERKS = {
  roof: { happinessDecay: -0.05 },
  pillars: { fullnessDecay: -0.05 },
  yard: { strokeHappiness: 1 },
  lanterns: { eventCoins: 5 },
  bowl: { feedFullness: 2 },
} as const;
