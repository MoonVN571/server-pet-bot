import type { Random } from '../application/ports.ts';
import type { PlayEvent } from '../application/use-cases/play-event.ts';
import type { Moment } from '../application/use-cases/start-moment.ts';
import { messagesIn } from './i18n/index.ts';
import type { PetChannel } from './pet-channel.ts';
import { petName, type Views } from './views.ts';

/** Turns a moment into a message in the pet channel. */
export class MomentPoster {
  constructor(
    private readonly channel: PetChannel,
    private readonly views: Views,
    private readonly play: PlayEvent,
    private readonly random: Random,
  ) {}

  async post(moment: Moment, now: number): Promise<void> {
    const { guild } = moment;
    if (moment.kind === 'event') {
      const messageId = await this.channel.send(guild, this.views.event(guild, moment.event, moment.pet));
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
      await this.channel.send(guild, needsHelp ? this.views.petCard(guild, star, now, line) : line);
    }
  }

  private pick<T>(options: readonly T[]): T {
    return options[Math.floor(this.random() * options.length)]!;
  }
}
