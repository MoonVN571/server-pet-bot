import { ActionRowBuilder, ButtonStyle, ChannelSelectMenuBuilder, ChannelType } from 'discord.js';
import { LANGUAGES, type Guild, type Mode } from '../../domain/guild.ts';
import { LANGUAGE_NAMES, type Messages } from '../i18n/index.ts';
import { ACCENT, type PanelKit, type View } from './kit.ts';

const MODES: Mode[] = ['shared', 'personal'];
const BIG_SERVER = 50;
const MAX_COAXERS = 5;

export interface SettingsContext {
  memberCount: number;
  /** Whether the shared pet still has to be adopted. */
  needsPet: boolean;
}

/** Every choice applies at once. Before the first setup, only the channel can be picked. */
export function settingsPanel(kit: PanelKit, t: Messages, guild: Guild | null, context: SettingsContext, note?: string): View {
  const channelMenu = new ChannelSelectMenuBuilder().setCustomId('setup:channel').setPlaceholder(t.setup.pickChannel).addChannelTypes(ChannelType.GuildText);
  if (guild) channelMenu.setDefaultChannels(guild.channelId);
  const container = kit.container(ACCENT.red, `## ${kit.icon('gate')} ${t.setup.title}`, guild ? undefined : t.setup.start, note && `\n${note}`)
    .addActionRowComponents(new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(channelMenu));
  if (!guild) return { components: [container], files: [] };

  const choice = (id: string, label: string, active: boolean) =>
    kit.button(id, label, null, active ? ButtonStyle.Primary : ButtonStyle.Secondary, active);
  const suggestPersonal = guild.mode === 'shared' && context.memberCount >= BIG_SERVER;
  container
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text([
      `**${t.setup.mode}**`, t.setup.modeHints[guild.mode], suggestPersonal ? `-# ${t.setup.tipPersonal}` : '',
    ].filter(Boolean).join('\n')))
    .addActionRowComponents(kit.buttons(...MODES.map((mode) => choice(`setup:mode:${mode}`, t.setup.modes[mode], guild.mode === mode))));
  if (guild.mode === 'shared') {
    container.addActionRowComponents(kit.menu('setup:coaxers', t.setup.coaxers(guild.coaxersNeeded), Array.from({ length: MAX_COAXERS }, (_, i) => ({
      value: String(i + 1), label: t.setup.coaxers(i + 1), selected: guild.coaxersNeeded === i + 1,
    }))));
  }
  container
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text(`**${t.setup.language}**`))
    .addActionRowComponents(kit.buttons(...LANGUAGES.map((language) => choice(`setup:language:${language}`, LANGUAGE_NAMES[language], guild.language === language))))
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text(`**${t.setup.moments}**`))
    .addActionRowComponents(kit.buttons(
      choice('setup:moments:on', t.setup.on, guild.momentsEnabled),
      choice('setup:moments:off', t.setup.off, !guild.momentsEnabled),
      kit.button('setup:event', t.setup.startEvent, 'foodTruck', ButtonStyle.Secondary, !guild.momentsEnabled || context.needsPet),
    ));
  if (context.needsPet) {
    container.addSeparatorComponents(kit.line())
      .addActionRowComponents(kit.buttons(kit.button('name:adopt', t.buttons.adopt, 'heart', ButtonStyle.Success)));
  }
  return { components: [container], files: [] };
}
