import type { ItemId } from './wardrobe.ts';

interface PlaceRules {
  /** The level of closeness that opens it. */
  level: number;
  common: readonly [string, string, string];
  rare: string;
  /** What a full set of souvenirs brings. */
  reward: ItemId;
}

/** Where a pet can go, nearest first. */
export const PLACES = {
  dongThap: { level: 0, common: ['lotusSeeds', 'lotusPod', 'littleSampan'], rare: 'goldenLotus', reward: 'lotusLeaf' },
  hoiAn: { level: 0, common: ['paperLantern', 'clayToy', 'potteryCup'], rare: 'waterLantern', reward: 'silkLantern' },
  daLat: { level: 1, common: ['pineCone', 'strawberryJam', 'artichoke'], rare: 'blueHydrangea', reward: 'woolSweater' },
  caiRang: { level: 1, common: ['pineapple', 'samplePole', 'woodenBoat'], rare: 'silverOar', reward: 'fruitBasket' },
  saPa: { level: 2, common: ['brocadeCloth', 'bambooFlute', 'chestnuts'], rare: 'wildOrchid', reward: 'bambooBasket' },
  hue: { level: 2, common: ['sesameCandy', 'poemHat', 'paperFan'], rare: 'jadeSeal', reward: 'courtRobe' },
  haLong: { level: 3, common: ['seaSnail', 'pebble', 'whitePearl'], rare: 'blackPearl', reward: 'divingMask' },
  phuQuoc: { level: 3, common: ['whiteSand', 'pepper', 'roseMyrtle'], rare: 'messageBottle', reward: 'seaBubbles' },
} as const satisfies Record<string, PlaceRules>;

export type PlaceId = keyof typeof PLACES;
export type SouvenirId = (typeof PLACES)[PlaceId]['common'][number] | (typeof PLACES)[PlaceId]['rare'];

export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
export const isPlace = (value: string | undefined): value is PlaceId => PLACE_IDS.includes(value as PlaceId);
/** The rare one comes last. */
export const souvenirsOf = (place: PlaceId): SouvenirId[] => [...PLACES[place].common, PLACES[place].rare];
export const SOUVENIR_IDS: SouvenirId[] = PLACE_IDS.flatMap(souvenirsOf);
export const isRare = (souvenir: SouvenirId) => PLACE_IDS.some((place) => PLACES[place].rare === souvenir);
