import { ChannelType, MessageFlags, PermissionFlagsBits, type ChatInputCommandInteraction } from 'discord.js';
import type { ConfigureGuild } from '../../application/use-cases/configure-guild.ts';
import type { GuildRepository } from '../../application/ports.ts';
import type { GuildSettings, Language, Mode } from '../../domain/guild.ts';
import type { Command } from '../contracts.ts';
import { LANGUAGE_NAMES, languageOf, messagesIn } from '../i18n/index.ts';
import { privateMessages } from '../replies.ts';
import type { Views } from '../views.ts';
import { command, localize } from './builder.ts';

const BIG_SERVER = 50;
const REQUIRED_PERMISSIONS = {
  ViewChannel: 'View Channel',
  SendMessages: 'Send Messages',
  EmbedLinks: 'Embed Links',
  AttachFiles: 'Attach Files',
  ManageChannels: 'Manage Channels',
} as const;
type Required = keyof typeof REQUIRED_PERMISSIONS;

export class SetupCommand implements Command {
  readonly definition = command(
    { en: 'setup', vi: 'caidat' },
    { en: 'Choose the pet channel, the mode and the language', vi: 'Chọn kênh, chế độ nuôi và ngôn ngữ' },
  )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) =>
      localize(o, { en: 'channel', vi: 'kenh' }, {
        en: 'A dedicated text channel. The bot WILL RENAME it', vi: 'Kênh chữ dành riêng cho pet. Bot SẼ ĐỔI TÊN kênh này',
      }).addChannelTypes(ChannelType.GuildText))
    .addStringOption((o) =>
      localize(o, { en: 'mode', vi: 'chedo' }, { en: 'Who raises the pets', vi: 'Nuôi chung hay nuôi riêng' }).addChoices(
        { name: 'Shared', name_localizations: { vi: 'Nuôi chung' }, value: 'shared' },
        { name: 'Personal', name_localizations: { vi: 'Nuôi riêng' }, value: 'personal' },
      ))
    .addStringOption((o) =>
      localize(o, { en: 'language', vi: 'ngonngu' }, { en: 'Language of public messages', vi: 'Ngôn ngữ của tin nhắn công khai' })
        .addChoices(...Object.entries(LANGUAGE_NAMES).map(([value, name]) => ({ name, value }))))
    .addIntegerOption((o) =>
      localize(o, { en: 'coaxers', vi: 'songuoidove' }, {
        en: 'Members needed to coax the shared pet back (default 3)', vi: 'Số người cần để dỗ pet chung về (mặc định 3)',
      }).setMinValue(1).setMaxValue(5))
    .addBooleanOption((o) =>
      localize(o, { en: 'events', vi: 'sukien' }, { en: 'Random events and pet chatter', vi: 'Sự kiện ngẫu nhiên và pet nói chuyện' }))
    .toJSON();

  constructor(
    private readonly configure: ConfigureGuild,
    private readonly guilds: GuildRepository,
    private readonly views: Views,
  ) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { guild, options } = interaction;
    const t = privateMessages(interaction);

    const current = await this.guilds.find(guild.id);
    const channelId = options.getChannel('channel')?.id ?? current?.channelId;
    if (!channelId) return void (await interaction.editReply(t.setup.channelRequired));
    const problem = await this.channelProblem(interaction, channelId);
    if (problem) return void (await interaction.editReply(problem));

    const changes: Partial<GuildSettings> = { channelId };
    const mode = options.getString('mode') as Mode | null;
    const language = options.getString('language') as Language | null;
    const coaxersNeeded = options.getInteger('coaxers');
    const momentsEnabled = options.getBoolean('events');
    if (mode) changes.mode = mode;
    if (language) changes.language = language;
    if (coaxersNeeded !== null) changes.coaxersNeeded = coaxersNeeded;
    if (momentsEnabled !== null) changes.momentsEnabled = momentsEnabled;

    const saved = await this.configure.execute(guild.id, changes, languageOf(interaction.locale), Date.now());
    if (!saved) return void (await interaction.editReply(t.setup.channelRequired));

    const text = messagesIn(saved.language).setup;
    const hints = [saved.mode === 'shared' ? text.nextShared : text.nextPersonal];
    if (saved.mode === 'shared' && guild.memberCount >= BIG_SERVER) hints.push(text.tipPersonal);
    await interaction.editReply(this.views.settings(saved, hints));
  }

  private async channelProblem(interaction: ChatInputCommandInteraction<'cached'>, channelId: string): Promise<string | null> {
    const t = privateMessages(interaction);
    const { guild } = interaction;
    const channel = await guild.channels.fetch(channelId).catch(() => null);
    if (channel?.type !== ChannelType.GuildText) return t.setup.channelUnavailable;
    const me = guild.members.me ?? (await guild.members.fetchMe());
    const missing = channel.permissionsFor(me).missing(Object.keys(REQUIRED_PERMISSIONS) as Required[]) as Required[];
    return missing.length > 0 ? t.setup.permissions(String(channel), missing.map((key) => REQUIRED_PERMISSIONS[key]).join(', ')) : null;
  }
}
