import type { GuildRepository } from '../application/ports.ts';
import type { PlayEvent } from '../application/use-cases/play-event.ts';
import type { RenameChannel } from '../application/use-cases/rename-channel.ts';
import type { StartMoment } from '../application/use-cases/start-moment.ts';
import { MINUTE } from '../domain/calendar.ts';
import type { Guild } from '../domain/guild.ts';
import type { ChatListener } from './chat-listener.ts';
import { messagesIn } from './i18n/index.ts';
import type { MomentPoster } from './moment-poster.ts';
import { eventPanel } from './panels/event-panel.ts';
import type { PanelKit } from './panels/kit.ts';
import type { PetChannel } from './pet-channel.ts';

/** Once a minute: closes finished events, starts new moments and updates channel names. */
export class Scheduler {
  private timer: NodeJS.Timeout | undefined;
  private running = false;

  constructor(
    private readonly guilds: GuildRepository,
    private readonly chat: ChatListener,
    private readonly channel: PetChannel,
    private readonly kit: PanelKit,
    private readonly poster: MomentPoster,
    private readonly play: PlayEvent,
    private readonly startMoment: StartMoment,
    private readonly renameChannel: RenameChannel,
  ) {}

  start(): void {
    this.timer = setInterval(() => void this.tick(), MINUTE);
    void this.tick();
  }

  stop(): void {
    clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const now = Date.now();
      this.chat.forgetOldChats(now);
      for (const guild of await this.guilds.list()) {
        if (!this.channel.exists(guild)) continue; // the bot was removed or the channel was deleted
        await this.visit(guild, now).catch((error) => console.error(`Tick failed for guild ${guild.id}`, error));
      }
    } catch (error) {
      console.error('Tick failed', error);
    } finally {
      this.running = false;
    }
  }

  private async visit(guild: Guild, now: number): Promise<void> {
    if (guild.isEventOver(now)) {
      const ended = await this.play.endIfOver(guild.id, now);
      if (ended?.event.messageId) {
        const t = messagesIn(ended.guild.language).event;
        const outcome = ended.event.goal === null ? t.ended : t.lost;
        await this.channel.edit(ended.guild, ended.event.messageId, eventPanel(this.kit, ended.guild, ended.event, outcome));
      }
    }

    const lastChatAt = this.chat.lastChatAt(guild.id);
    if (guild.isMomentDue(now, lastChatAt)) {
      const moment = await this.startMoment.ifDue(guild.id, lastChatAt, now);
      if (moment) await this.poster.post(moment, now);
    }

    const name = await this.renameChannel.begin(guild.id, now);
    // Not awaited: Discord may hold a rate limited rename for minutes.
    if (name) void this.channel.rename(guild, name).then((done) => (done ? this.renameChannel.confirm(guild.id, name) : undefined))
      .catch((error) => console.error(`Could not record a rename in guild ${guild.id}`, error));
  }
}
