import { ButtonStyle } from 'discord.js';
import { LANGUAGES, type Guild } from '../../domain/guild.ts';
import { LANGUAGE_NAMES, type Messages } from '../i18n/index.ts';
import { ACCENT, type PanelKit, type View } from './kit.ts';

const MAX_COAXERS = 5;

export interface SettingsContext {
  hasPet: boolean;
  /** Whether the bot may read messages, which prefix commands need. */
  readsMessages: boolean;
}

/** Every choice applies at once. */
export function settingsPanel(kit: PanelKit, t: Messages, guild: Guild, { hasPet, readsMessages }: SettingsContext, note?: string): View {
  const choice = (id: string, label: string, active: boolean) =>
    kit.button(id, label, null, active ? ButtonStyle.Primary : ButtonStyle.Secondary, active);

  const container = kit.container(ACCENT.red, `## ${kit.icon('gate')} ${t.setup.title}`, note && `\n${note}`)
    .addTextDisplayComponents(kit.text(`**${t.setup.prefix(guild.prefix)}**\n${t.setup.prefixHint(guild.prefix)}${readsMessages ? '' : `\n-# ${t.setup.noContent}`}`))
    .addActionRowComponents(kit.buttons(kit.button('prefix:change', t.setup.changePrefix, 'rename')))
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text(`**${t.setup.language}**`))
    .addActionRowComponents(kit.buttons(...LANGUAGES.map((language) => choice(`setup:language:${language}`, LANGUAGE_NAMES[language], guild.language === language))))
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text(`**${t.setup.moments}**`))
    .addActionRowComponents(kit.buttons(
      choice('setup:moments:on', t.setup.on, guild.momentsEnabled),
      choice('setup:moments:off', t.setup.off, !guild.momentsEnabled),
    ))
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text(`**${t.setup.server}**\n${t.setup.serverHint}`));
  if (hasPet) {
    container.addActionRowComponents(kit.menu('setup:coaxers', t.setup.coaxers(guild.coaxersNeeded), Array.from({ length: MAX_COAXERS }, (_, i) => ({
      value: String(i + 1), label: t.setup.coaxers(i + 1), selected: guild.coaxersNeeded === i + 1,
    }))));
  } else {
    container.addActionRowComponents(kit.buttons(kit.button('setup:adopt', t.buttons.adoptServer, 'heart', ButtonStyle.Success)));
  }
  return { components: [container], files: [] };
}
