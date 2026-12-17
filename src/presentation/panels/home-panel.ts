import { ButtonStyle } from 'discord.js';
import type { Household } from '../../application/households.ts';
import { HOME_PARTS, MAX_LEVEL, type HomePart } from '../../domain/home.ts';
import type { Messages } from '../i18n/index.ts';
import { encodeRef } from '../refs.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

const OFFERS = [10, 50];

/** Where coins become a better gate. */
export function homePanel(kit: PanelKit, t: Messages, home: Household, now: number, selected: HomePart = 'roof', note?: string): View {
  const { pet, coins } = home;
  const id = encodeRef(home.ref);
  const { file, gallery } = kit.picture(pet, now, t.home.title(pet.name));
  const list = HOME_PARTS.map((part) => {
    const { level, paid } = pet.home[part];
    const missing = pet.missingFor(part);
    const name = `${t.home.parts[part].name} · ${t.home.level(level)} ${'◆'.repeat(level)}${'◇'.repeat(MAX_LEVEL - level)}`;
    return `${part === selected ? `**${name}**` : name} · ${missing === null ? t.home.max : `${paid}/${paid + missing} ${t.coins}`}`;
  });

  const missing = pet.missingFor(selected);
  const affordable = Math.min(missing ?? 0, coins);
  const offers = [...OFFERS.filter((offer) => offer < affordable), affordable];
  const container = kit.container(
    ACCENT.red, `## ${kit.icon('gate')} ${t.home.title(petName(pet))}`, kit.coins(coins),
    home.ref === 'server' ? t.home.serverHint : t.home.coupleHint, note && `\n${note}`,
  )
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text(list.join('\n')))
    .addActionRowComponents(kit.menu(`home:pick:${id}`, t.home.pick, HOME_PARTS.map((part) => ({
      value: part, label: `${t.home.parts[part].name} · ${t.home.level(pet.home[part].level)}`, description: t.home.parts[part].perk, selected: part === selected,
    }))));
  if (affordable > 0) {
    container.addActionRowComponents(kit.buttons(...offers.map((offer) =>
      kit.button(`home:give:${id}:${selected}:${offer}`, t.home.give(offer), 'lostCoin', offer === affordable ? ButtonStyle.Success : ButtonStyle.Secondary))));
  } else {
    container.addTextDisplayComponents(kit.text(`-# ${missing === null ? t.home.maxLevel : t.home.noCoins}`));
  }
  return { components: [container], files: [file] };
}
