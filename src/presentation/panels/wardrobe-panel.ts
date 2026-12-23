import { ButtonStyle, userMention } from 'discord.js';
import { CoupleHousehold, type Household } from '../../application/households.ts';
import { isTet } from '../../domain/season.ts';
import { comesFromTrips, isSold, ITEM_IDS, ITEMS, itemsFor, NEEDS_CONSENT_FROM, SLOTS, type ItemId, type Slot } from '../../domain/wardrobe.ts';
import type { Messages } from '../i18n/index.ts';
import { encodeRef } from '../refs.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

export interface WardrobeView {
  /** The kind of items on offer. A selected item brings its own. */
  slot?: Slot | undefined;
  selected?: ItemId | undefined;
  note?: string | undefined;
}

/** The picture already wears the selected item, so people see it before they buy it. */
export function wardrobePanel(kit: PanelKit, t: Messages, home: Household, now: number, { slot = 'head', selected, note }: WardrobeView = {}): View {
  const { pet, coins } = home;
  const id = encodeRef(home.ref);
  const shelf = itemsFor(selected ? ITEMS[selected].slot : slot);
  const ownedIn = (items: readonly ItemId[]) => t.wardrobe.ownedCount(items.filter((item) => pet.owns(item)).length, items.length);
  const outfit = selected ? { ...pet.outfit, [ITEMS[selected].slot]: selected } : pet.outfit;
  const { file, gallery } = kit.picture(pet, now, t.wardrobe.title(pet.name), outfit);
  const statusOf = (item: ItemId) =>
    pet.isWearing(item) ? t.wardrobe.wearing : pet.owns(item) ? t.wardrobe.owned : comesFromTrips(item) ? t.wardrobe.tripReward
      : `${ITEMS[item].price} ${t.coins}${'season' in ITEMS[item] ? ` · ${t.tet.seasonal}` : ''}`;

  const container = kit.container(
    ACCENT.copper, `## ${kit.icon('wardrobe')} ${t.wardrobe.title(petName(pet))}`, `${kit.coins(coins)} · ${ownedIn(ITEM_IDS)}`,
    selected && !pet.isWearing(selected) ? t.wardrobe.tryOn(t.wardrobe.items[selected]) : undefined, note && `\n${note}`,
  )
    .addMediaGalleryComponents(gallery)
    .addActionRowComponents(kit.menu(`wardrobe:slot:${id}`, t.wardrobe.pickSlot, SLOTS.map((kind) => ({
      value: kind, label: t.wardrobe.slots[kind], description: ownedIn(itemsFor(kind)), icon: itemsFor(kind)[0]!, selected: kind === ITEMS[shelf[0]!].slot,
    }))))
    .addActionRowComponents(kit.menu(`wardrobe:pick:${id}`, t.wardrobe.pick, shelf.map((item) => ({
      value: item, label: t.wardrobe.items[item], description: statusOf(item), icon: item, selected: item === selected,
    }))));
  if (selected) {
    const { price, slot: place } = ITEMS[selected];
    const asks = home instanceof CoupleHousehold && price >= NEEDS_CONSENT_FROM;
    const sold = isSold(selected, isTet(now));
    // A reward has no price, so there is no button until the pet owns it.
    const action = pet.owns(selected)
      ? kit.button(`wardrobe:wear:${id}:${selected}`, pet.isWearing(selected) ? t.buttons.takeOff : t.buttons.putOn, selected, pet.isWearing(selected) ? ButtonStyle.Secondary : ButtonStyle.Primary)
      : kit.button(`wardrobe:buy:${id}:${selected}`, asks ? t.wardrobe.ask(price) : t.wardrobe.buy(price), 'lostCoin', ButtonStyle.Success, coins < price || !sold);
    if (pet.owns(selected) || !comesFromTrips(selected)) container.addActionRowComponents(kit.buttons(action));
    if (!pet.owns(selected) && !sold) container.addTextDisplayComponents(kit.text(`-# ${comesFromTrips(selected) ? t.wardrobe.fromTrips : t.wardrobe.outOfSeason}`));
    else if (!pet.owns(selected) && coins < price) container.addTextDisplayComponents(kit.text(`-# ${t.home.noCoins}`));
    if (pet.stage.id === 'egg' && (place === 'neck' || place === 'body')) container.addTextDisplayComponents(kit.text(`-# ${t.wardrobe.tooSmall}`));
  }

  const wish = home instanceof CoupleHousehold ? home.couple.wish : null;
  if (wish) {
    const own = wish.by === home.user.id;
    container.addSeparatorComponents(kit.line())
      .addTextDisplayComponents(kit.text([
        t.wardrobe.wish(userMention(wish.by), t.wardrobe.items[wish.item], kit.coins(ITEMS[wish.item].price)), own ? `-# ${t.wardrobe.asked}` : '',
      ].filter(Boolean).join('\n')))
      .addActionRowComponents(kit.buttons(
        ...(own ? [] : [kit.button(`wardrobe:agree:${id}`, t.buttons.agree, 'heart', ButtonStyle.Success)]),
        kit.button(`wardrobe:refuse:${id}`, own ? t.buttons.takeBack : t.buttons.refuse, null),
      ));
  }
  return { components: [container], files: [file] };
}
