import { ButtonStyle } from 'discord.js';
import type { Overview } from '../../application/use-cases/get-overview.ts';
import { ITEM_IDS, ITEMS, type ItemId } from '../../domain/wardrobe.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

/** The picture already wears the selected item, so members see it before they buy it. */
export function wardrobePanel(kit: PanelKit, t: Messages, { pet, member }: Overview, now: number, selected?: ItemId, note?: string): View {
  const outfit = selected ? { ...pet.outfit, [ITEMS[selected].slot]: selected } : pet.outfit;
  const { file, gallery } = kit.picture(pet, now, t.wardrobe.title(pet.name), outfit);
  const statusOf = (item: ItemId) =>
    pet.isWearing(item) ? t.wardrobe.wearing : pet.owns(item) ? t.wardrobe.owned : `${ITEMS[item].price} ${t.coins}`;

  const container = kit.container(
    ACCENT.copper, `## ${kit.icon('wardrobe')} ${t.wardrobe.title(petName(pet))}`, kit.coins(member.coins),
    selected && !pet.isWearing(selected) ? t.wardrobe.tryOn(t.wardrobe.items[selected]) : undefined, note && `\n${note}`,
  )
    .addMediaGalleryComponents(gallery)
    .addActionRowComponents(kit.menu('wardrobe:pick', t.wardrobe.pick, ITEM_IDS.map((item) => ({
      value: item, label: t.wardrobe.items[item], description: statusOf(item), icon: item, selected: item === selected,
    }))));
  if (selected) {
    const { price, slot } = ITEMS[selected];
    const action = pet.isWearing(selected)
      ? kit.button(`wardrobe:wear:${selected}`, t.buttons.takeOff, selected)
      : pet.owns(selected)
        ? kit.button(`wardrobe:wear:${selected}`, t.buttons.putOn, selected, ButtonStyle.Primary)
        : kit.button(`wardrobe:buy:${selected}`, t.wardrobe.buy(price), 'lostCoin', ButtonStyle.Success, member.coins < price);
    container.addActionRowComponents(kit.buttons(action));
    if (!pet.owns(selected) && member.coins < price) container.addTextDisplayComponents(kit.text(`-# ${t.home.noCoins}`));
    if (pet.stage.id === 'egg' && (slot === 'neck' || slot === 'body')) container.addTextDisplayComponents(kit.text(`-# ${t.wardrobe.pebble}`));
  }
  return { components: [container], files: [file] };
}
