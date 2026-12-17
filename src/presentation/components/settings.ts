import { ChannelType, type Guild as DiscordGuild, type RepliableInteraction } from 'discord.js';
import type { PetFinder } from '../../application/pet-finder.ts';
import type { GuildRepository } from '../../application/ports.ts';
import type { ConfigureGuild } from '../../application/use-cases/configure-guild.ts';
import type { StartMoment } from '../../application/use-cases/start-moment.ts';
import type { GuildSettings } from '../../domain/guild.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { languageOf, type Messages } from '../i18n/index.ts';
import type { MomentPoster } from '../moment-poster.ts';
import { relative, type PanelKit, type View } from '../panels/kit.ts';
import { settingsPanel } from '../panels/settings-panel.ts';
import { canManage, privateMessages, redraw, whisper } from '../replies.ts';

const REQUIRED_PERMISSIONS = {
  ViewChannel: 'View Channel',
  SendMessages: 'Send Messages',
  EmbedLinks: 'Embed Links',
  AttachFiles: 'Attach Files',
  ManageChannels: 'Manage Channels',
} as const;
type Required = keyof typeof REQUIRED_PERMISSIONS;

export class SettingsHandler implements ComponentHandler {
  readonly prefix = 'setup';

  constructor(
    private readonly guilds: GuildRepository,
    private readonly finder: PetFinder,
    private readonly configure: ConfigureGuild,
    private readonly startMoment: StartMoment,
    private readonly poster: MomentPoster,
    private readonly kit: PanelKit,
  ) {}

  async panelFor(interaction: RepliableInteraction<'cached'>, note?: string): Promise<View> {
    const { guild: server } = interaction;
    const guild = await this.guilds.find(server.id);
    const needsPet = (await this.finder.find(server.id, { kind: 'shared' }, Date.now())).kind === 'noPet';
    return settingsPanel(this.kit, privateMessages(interaction), guild, { memberCount: server.memberCount, needsPet }, note);
  }

  async execute(interaction: ComponentInteraction, [field, value]: string[]): Promise<void> {
    const t = privateMessages(interaction);
    if (!canManage(interaction)) return whisper(interaction, t.setup.forbidden);
    await interaction.deferUpdate();
    if (field === 'event') return redraw(interaction, await this.panelFor(interaction, await this.startEvent(interaction.guildId, t)));

    const picked = interaction.isAnySelectMenu() ? interaction.values[0] : value;
    const changes = this.changesFrom(field, picked);
    if (!changes) return;
    const problem = changes.channelId ? await this.channelProblem(interaction.guild, changes.channelId, t) : null;
    if (!problem) await this.configure.execute(interaction.guildId, changes, languageOf(interaction.locale), Date.now());
    await redraw(interaction, await this.panelFor(interaction, problem ?? undefined));
  }

  private changesFrom(field: string | undefined, value: string | undefined): Partial<GuildSettings> | null {
    if (!value) return null;
    if (field === 'channel') return { channelId: value };
    if (field === 'mode' && (value === 'shared' || value === 'personal')) return { mode: value };
    if (field === 'language' && (value === 'en' || value === 'vi')) return { language: value };
    if (field === 'moments') return { momentsEnabled: value === 'on' };
    const coaxersNeeded = Number(value);
    return field === 'coaxers' && coaxersNeeded >= 1 && coaxersNeeded <= 5 ? { coaxersNeeded } : null;
  }

  private async startEvent(guildId: string, t: Messages): Promise<string> {
    const now = Date.now();
    const result = await this.startMoment.eventNow(guildId, now);
    switch (result.kind) {
      case 'notSetUp': return t.missing.notSetUp;
      case 'noPet': return t.event.unavailable;
      case 'busy': return t.event.busy;
      case 'tooSoon': return t.event.tooSoon(relative(result.readyAt));
      case 'event':
        await this.poster.post(result, now);
        return `${t.event.started} <#${result.guild.channelId}>`;
    }
  }

  private async channelProblem(server: DiscordGuild, channelId: string, t: Messages): Promise<string | null> {
    const channel = await server.channels.fetch(channelId).catch(() => null);
    if (channel?.type !== ChannelType.GuildText) return t.setup.channelUnavailable;
    const me = server.members.me ?? (await server.members.fetchMe());
    const missing = channel.permissionsFor(me).missing(Object.keys(REQUIRED_PERMISSIONS) as Required[]) as Required[];
    return missing.length > 0 ? t.setup.permissions(String(channel), missing.map((key) => REQUIRED_PERMISSIONS[key]).join(', ')) : null;
  }
}
