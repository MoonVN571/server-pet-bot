import { ButtonStyle } from 'discord.js';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, type PanelKit, type View } from './kit.ts';

/** Shown in place of a pet to a member who may adopt one. */
export function adoptPanel(kit: PanelKit, t: Messages): View {
  const container = kit.container(ACCENT.gold, `## ${kit.icon('egg')} ${t.buttons.adopt}`, t.missing.noOwnPet)
    .addActionRowComponents(kit.buttons(kit.button('name:adopt', t.buttons.adopt, 'heart', ButtonStyle.Success)));
  return { components: [container], files: [] };
}
