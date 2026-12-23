import { InteractionContextType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { RELATIONS } from '../../domain/invite.ts';
import { en } from '../i18n/en.ts';
import { vi } from '../i18n/vi.ts';

interface Described {
  setName(name: string): this;
  setDescription(description: string): this;
  setDescriptionLocalizations(descriptions: { vi: string }): this;
}

/** Names stay English for everyone; descriptions follow each person's Discord language. */
const named = <T extends Described>(target: T, name: string, english: string, vietnamese: string): T =>
  target.setName(name).setDescription(english).setDescriptionLocalizations({ vi: vietnamese });

const command = (name: string, english: string, vietnamese: string) =>
  named(new SlashCommandBuilder(), name, english, vietnamese).setContexts(InteractionContextType.Guild);

const help = (key: keyof typeof en.help.commands) => [en.help.commands[key], vi.help.commands[key]] as const;

export const SLASH_COMMANDS = [
  command('pet', ...help('pet')).addUserOption((o) => named(o, 'member', 'Whose pet to visit', 'Ghé thăm pet của ai')),
  command('couple', ...help('couple'))
    .addSubcommand((s) => named(s, 'invite', ...help('invite'))
      .addUserOption((o) => named(o, 'member', 'Who to invite', 'Người muốn mời').setRequired(true))
      .addStringOption((o) => named(o, 'relation', 'What you are to each other', 'Hai bạn là gì của nhau')
        .addChoices(RELATIONS.map((relation) => ({ name: en.relations[relation], name_localizations: { vi: vi.relations[relation] }, value: relation })))))
    .addSubcommand((s) => named(s, 'status', ...help('couple')))
    .addSubcommand((s) => named(s, 'garden', ...help('garden'))),
  command('trip', ...help('trip')),
  command('album', ...help('album')),
  command('server-pet', ...help('serverpet')),
  command('daily', ...help('daily')),
  command('leaderboard', ...help('top')),
  command('profile', ...help('profile')),
  command('setup', ...help('setup')).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  command('help', en.help.title, vi.help.title),
].map((builder) => builder.toJSON());
