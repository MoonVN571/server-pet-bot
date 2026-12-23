import {
  ButtonStyle, MessageFlags, PermissionFlagsBits, type Guild as DiscordGuild, type Message, type RepliableInteraction, type User,
} from 'discord.js';
import type { Actor, HomeRef } from '../application/households.ts';
import { languageOf, messagesIn, type Messages } from './i18n/index.ts';
import { notePanel } from './panels/couple-panels.ts';
import { ACCENT, type PanelKit, type View } from './panels/kit.ts';
import type { PageId, Pages } from './pages.ts';
import { encodeRef } from './refs.ts';
import type { ServerSettings } from './server-settings.ts';

/** Who is talking to the bot and how to answer, the same for slash commands, buttons, forms and plain messages. */
export abstract class Context {
  constructor(readonly user: User, readonly server: DiscordGuild, readonly canManage: boolean, private readonly locale: string, protected readonly settings: ServerSettings) {}

  get actor(): Actor {
    return { guildId: this.server.id, userId: this.user.id, canManage: this.canManage };
  }

  /** For replies only this person reads. */
  get t(): Messages {
    return messagesIn(languageOf(this.locale));
  }

  get language() {
    return languageOf(this.locale);
  }

  /** For messages everyone reads. */
  publicMessages(): Promise<Messages> {
    return this.settings.messagesOf(this.server.id, this.locale);
  }

  prefix(): Promise<string> {
    return this.settings.prefixOf(this.server.id);
  }

  /** Posts a panel for everyone. Only the people in `ping` are notified. */
  abstract show(view: View, ping?: readonly string[]): Promise<void>;
  /** Plain text for everyone. */
  abstract say(text: string, ping?: readonly string[]): Promise<void>;
  /** A short answer, private where Discord allows it. */
  abstract whisper(text: string): Promise<void>;
  /** Opens a page that only this person sees. */
  abstract open(page: PageId, ref: HomeRef): Promise<void>;
}

export class InteractionContext extends Context {
  constructor(private readonly interaction: RepliableInteraction<'cached'>, private readonly pages: Pages, settings: ServerSettings) {
    super(interaction.user, interaction.guild, interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild), interaction.locale, settings);
  }

  show(view: View, ping: readonly string[] = []): Promise<void> {
    return this.send({ ...view, flags: MessageFlags.IsComponentsV2, allowedMentions: { users: ping } });
  }

  say(content: string, ping: readonly string[] = []): Promise<void> {
    return this.send({ content, allowedMentions: { users: ping } });
  }

  whisper(content: string): Promise<void> {
    return this.send({ content, flags: MessageFlags.Ephemeral });
  }

  async open(page: PageId, ref: HomeRef): Promise<void> {
    const result = await this.pages.render(page, ref, this, Date.now());
    if (typeof result === 'string') return this.whisper(result);
    await this.send({ ...result, flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral] });
  }

  private async send(message: Parameters<RepliableInteraction['followUp']>[0] & object): Promise<void> {
    const { interaction } = this;
    if (interaction.deferred || interaction.replied) await interaction.followUp(message as never);
    else await interaction.reply(message as never);
  }
}

/** A command typed as a message. Nothing can be private here, so private pages are offered behind a button. */
export class MessageContext extends Context {
  /** Messages carry no language of their own, so the server's counts: `own` holds its texts. */
  constructor(private readonly message: Message<true>, private readonly own: Messages, private readonly kit: PanelKit, settings: ServerSettings) {
    super(message.author, message.guild, message.member?.permissions.has(PermissionFlagsBits.ManageGuild) ?? false, message.guild.preferredLocale, settings);
  }

  override get t(): Messages {
    return this.own;
  }

  async show(view: View, ping: readonly string[] = []): Promise<void> {
    await this.message.reply({ ...view, flags: MessageFlags.IsComponentsV2, allowedMentions: { users: ping, repliedUser: false } });
  }

  async say(content: string, ping: readonly string[] = []): Promise<void> {
    await this.message.reply({ content, allowedMentions: { users: ping, repliedUser: false } });
  }

  whisper(text: string): Promise<void> {
    return this.show(notePanel(this.kit, text));
  }

  async open(page: PageId, ref: HomeRef): Promise<void> {
    const { t } = this;
    const titles: Record<PageId, string> = {
      home: t.buttons.home, wardrobe: t.buttons.wardrobe, quests: t.quests.title, activity: t.activity.title, top: t.leaderboard.caretakers,
      dice: t.dice.title, trip: t.trip.title, album: t.album.title, couple: t.couple.title, couples: t.ranking.title, garden: t.garden.title, profile: t.profile.title, setup: t.setup.title, dev: t.dev.title,
    };
    const button = this.kit.button(`open:${page}:${encodeRef(ref)}`, t.buttons.open, null, ButtonStyle.Primary);
    await this.show({ components: [this.kit.container(ACCENT.stone, `**${titles[page]}**`).addActionRowComponents(this.kit.buttons(button))], files: [] });
  }
}
