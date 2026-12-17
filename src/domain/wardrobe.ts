export const ITEMS = {
  conicalHat: { slot: 'head', price: 150 },
  lotusCrown: { slot: 'head', price: 300 },
  sunglasses: { slot: 'eyes', price: 250 },
  checkScarf: { slot: 'neck', price: 150 },
  bowTie: { slot: 'neck', price: 200 },
  brocadeVest: { slot: 'body', price: 500 },
} as const satisfies Record<string, { slot: string; price: number }>;

/** In a couple, the other person has to agree to anything this expensive. */
export const NEEDS_CONSENT_FROM = 300;

export type ItemId = keyof typeof ITEMS;
export type Slot = (typeof ITEMS)[ItemId]['slot'];
export type Outfit = Partial<Record<Slot, ItemId>>;

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const isItem = (value: string | undefined): value is ItemId => ITEM_IDS.includes(value as ItemId);

export interface Wardrobe {
  owned: ItemId[];
  worn: Outfit;
}
