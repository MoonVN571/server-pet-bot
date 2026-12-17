import type { Random } from '../application/ports.ts';
import type { PlayEvent } from '../application/use-cases/play-event.ts';
import type { Moment } from '../application/use-cases/start-moment.ts';
import { messagesIn } from './i18n/index.ts';
import { eventPanel } from './panels/event-panel.ts';
import { petName, type PanelKit } from './panels/kit.ts';
import { petPanel } from './panels/pet-panel.ts';
import type { PetChannel } from './pet-channel.ts';

/** Turns a moment into a message in the pet channel. */
export class MomentPoster {
  constructor(
    private readonly channel: PetChannel,
    private readonly kit: PanelKit,
    private readonly play: PlayEvent,
    private readonly random: Random,
  ) {}

  async post(moment: Moment, now: number): Promise<void> {
    const { guild } = moment;
    if (moment.kind === 'event') {
      const messageId = await this.channel.send(guild, eventPanel(this.kit, guild, moment.event));
      if (messageId) await this.play.attachMessage(guild.id, moment.event.startedAt, messageId);
      return;
    }

    const { talk } = messagesIn(guild.language);
    const [star, friend] = moment.pets;
    if (!star) return;
    if (friend && !star.ranAway && !friend.ranAway) {
      await this.channel.send(guild, this.pick(talk.pair)(petName(star), petName(friend)));
    } else {
      const line = this.pick(talk[star.state])(petName(star));
      // A pet that needs something brings its card along, so members can react right away.
      const needsHelp = star.state !== 'normal' && star.state !== 'asleep';
      await this.channel.send(guild, needsHelp ? petPanel(this.kit, guild, star, now, line) : line);
    }
  }

  private pick<T>(options: readonly T[]): T {
    return options[Math.floor(this.random() * options.length)]!;
  }
}
