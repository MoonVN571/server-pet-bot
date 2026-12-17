import { ButtonStyle, userMention } from 'discord.js';
import { CoupleHousehold, type Household } from '../../application/households.ts';
import { ITEM_IDS, ITEMS, NEEDS_CONSENT_FROM, type ItemId } from '../../domain/wardrobe.ts';
import type { Messages } from '../i18n/index.ts';
import { encodeRef } from '../refs.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

/** The picture already wears the selected item, so people see it before they buy it. */
export function wardrobePanel(kit: PanelKit, t: Messages, home: Household, now: number, selected?: ItemId, note?: string): View {
  const { pet, coins } = home;
  const id = encodeRef(home.ref);
  const outfit = selected ? { ...pet.outfit, [ITEMS[selected].slot]: selected } : pet.outfit;
  const { file, gallery } = kit.picture(pet, now, t.wardrobe.title(pet.name), outfit);
  const statusOf = (item: ItemId) =>
    pet.isWearing(item) ? t.wardrobe.wearing : pet.owns(item) ? t.wardrobe.owned : `${ITEMS[item].price} ${t.coins}`;

  const container = kit.container(
    ACCENT.copper, `## ${kit.icon('wardrobe')} ${t.wardrobe.title(petName(pet))}`, kit.coins(coins),
    selected && !pet.isWearing(selected) ? t.wardrobe.tryOn(t.wardrobe.items[selected]) : undefined, note && `\n${note}`,
  )
    .addMediaGalleryComponents(gallery)
    .addActionRowComponents(kit.menu(`wardrobe:pick:${id}`, t.wardrobe.pick, ITEM_IDS.map((item) => ({
      value: item, label: t.wardrobe.items[item], description: statusOf(item), icon: item, selected: item === selected,
    }))));
  if (selected) {
    const { price, slot } = ITEMS[selected];
    const asks = home instanceof CoupleHousehold && price >= NEEDS_CONSENT_FROM;
    const action = pet.owns(selected)
      ? kit.button(`wardrobe:wear:${id}:${selected}`, pet.isWearing(selected) ? t.buttons.takeOff : t.buttons.putOn, selected, pet.isWearing(selected) ? ButtonStyle.Secondary : ButtonStyle.Primary)
      : kit.button(`wardrobe:buy:${id}:${selected}`, asks ? t.wardrobe.ask(price) : t.wardrobe.buy(price), 'lostCoin', ButtonStyle.Success, coins < price);
    container.addActionRowComponents(kit.buttons(action));
    if (!pet.owns(selected) && coins < price) container.addTextDisplayComponents(kit.text(`-# ${t.home.noCoins}`));
    if (pet.stage.id === 'egg' && (slot === 'neck' || slot === 'body')) container.addTextDisplayComponents(kit.text(`-# ${t.wardrobe.tooSmall}`));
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
