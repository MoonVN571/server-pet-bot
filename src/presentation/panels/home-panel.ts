import { ButtonStyle } from 'discord.js';
import type { Overview } from '../../application/use-cases/get-overview.ts';
import { HOME_PARTS, MAX_LEVEL, type HomePart } from '../../domain/home.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, petName, type PanelKit, type View } from './kit.ts';

const OFFERS = [10, 50];

/** Where coins become a better gate. Private, so it uses the member's own language. */
export function homePanel(kit: PanelKit, t: Messages, { pet, member }: Overview, now: number, selected: HomePart = 'roof', note?: string): View {
  const { file, gallery } = kit.picture(pet, now, t.home.title(pet.name));
  const status = (part: HomePart) => {
    const { paid } = pet.home[part];
    const missing = pet.missingFor(part);
    return missing === null ? t.home.max : `${paid}/${paid + missing} ${t.coins}`;
  };
  const list = HOME_PARTS.map((part) => {
    const { level } = pet.home[part];
    const name = `${t.home.parts[part].name} · ${t.home.level(level)} ${'◆'.repeat(level)}${'◇'.repeat(MAX_LEVEL - level)}`;
    return `${part === selected ? `**${name}**` : name} · ${status(part)}`;
  });

  const missing = pet.missingFor(selected);
  const affordable = Math.min(missing ?? 0, member.coins);
  const offers = [...OFFERS.filter((offer) => offer < affordable), affordable];
  const container = kit.container(
    ACCENT.red, `## ${kit.icon('gate')} ${t.home.title(petName(pet))}`, `${kit.coins(member.coins)}`, pet.ownerId === null ? t.home.sharedHint : undefined, note && `\n${note}`,
  )
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text(list.join('\n')))
    .addActionRowComponents(kit.menu('home:pick', t.home.pick, HOME_PARTS.map((part) => ({
      value: part, label: `${t.home.parts[part].name} · ${t.home.level(pet.home[part].level)}`, description: t.home.parts[part].perk, selected: part === selected,
    }))));
  if (affordable > 0) {
    container.addActionRowComponents(kit.buttons(...offers.map((offer) =>
      kit.button(`home:give:${selected}:${offer}`, t.home.give(offer), 'lostCoin', offer === affordable ? ButtonStyle.Success : ButtonStyle.Secondary))));
  } else {
    container.addTextDisplayComponents(kit.text(`-# ${missing === null ? t.home.maxLevel : t.home.noCoins}`));
  }
  return { components: [container], files: [file] };
}
