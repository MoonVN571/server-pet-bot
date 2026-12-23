/** In the order they are offered. One item fits in each. */
export const SLOTS = ['head', 'eyes', 'neck', 'body', 'back', 'held', 'aura'] as const;
export type Slot = (typeof SLOTS)[number];
export const isSlot = (value: string | undefined): value is Slot => SLOTS.includes(value as Slot);

export const ITEMS = {
  partyHat: { slot: 'head', price: 120 },
  conicalHat: { slot: 'head', price: 150 },
  beanie: { slot: 'head', price: 160 },
  helmet: { slot: 'head', price: 180 },
  turban: { slot: 'head', price: 220 },
  lotusCrown: { slot: 'head', price: 300 },
  royalCrown: { slot: 'head', price: 900 },

  eyePatch: { slot: 'eyes', price: 120 },
  roundGlasses: { slot: 'eyes', price: 150 },
  sunglasses: { slot: 'eyes', price: 250 },
  heartGlasses: { slot: 'eyes', price: 280 },

  checkScarf: { slot: 'neck', price: 150 },
  bowTie: { slot: 'neck', price: 200 },
  flowerGarland: { slot: 'neck', price: 220 },
  pearlNecklace: { slot: 'neck', price: 350 },

  raincoat: { slot: 'body', price: 260 },
  overalls: { slot: 'body', price: 280 },
  starShirt: { slot: 'body', price: 290 },
  brocadeVest: { slot: 'body', price: 500 },
  aoDai: { slot: 'body', price: 400, season: 'tet' },

  backpack: { slot: 'back', price: 250 },
  kite: { slot: 'back', price: 280 },
  cape: { slot: 'back', price: 400 },
  wings: { slot: 'back', price: 700 },

  palmFan: { slot: 'held', price: 90 },
  balloon: { slot: 'held', price: 100 },
  milkTea: { slot: 'held', price: 120 },
  starLantern: { slot: 'held', price: 260 },
  redEnvelope: { slot: 'held', price: 150, season: 'tet' },
  banhChung: { slot: 'held', price: 200, season: 'tet' },

  hearts: { slot: 'aura', price: 400 },
  blossoms: { slot: 'aura', price: 450 },
  fireflies: { slot: 'aura', price: 600 },

  // Rewards for complete sets of souvenirs, never sold.
  lotusLeaf: { slot: 'head', price: 0, source: 'trip' },
  divingMask: { slot: 'eyes', price: 0, source: 'trip' },
  woolSweater: { slot: 'body', price: 0, source: 'trip' },
  courtRobe: { slot: 'body', price: 0, source: 'trip' },
  fruitBasket: { slot: 'back', price: 0, source: 'trip' },
  bambooBasket: { slot: 'back', price: 0, source: 'trip' },
  silkLantern: { slot: 'held', price: 0, source: 'trip' },
  seaBubbles: { slot: 'aura', price: 0, source: 'trip' },
} as const satisfies Record<string, { slot: Slot; price: number; season?: 'tet'; source?: 'trip' }>;

/** In a couple, the other person has to agree to anything this expensive. */
export const NEEDS_CONSENT_FROM = 300;

export type ItemId = keyof typeof ITEMS;
export type Outfit = Partial<Record<Slot, ItemId>>;

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const isItem = (value: string | undefined): value is ItemId => ITEM_IDS.includes(value as ItemId);
export const comesFromTrips = (item: ItemId) => 'source' in ITEMS[item];
/** Seasonal items are sold only in their season; once owned they stay. */
export const isSold = (item: ItemId, tet: boolean) => !comesFromTrips(item) && (!('season' in ITEMS[item]) || tet);

export const itemsFor = (slot: Slot): ItemId[] => ITEM_IDS.filter((item) => ITEMS[item].slot === slot);

export interface Wardrobe {
  owned: ItemId[];
  worn: Outfit;
}
