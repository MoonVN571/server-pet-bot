import { isTet } from '../../domain/season.ts';
import { eventsFor, type ActiveEvent } from '../../domain/pet-event.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';
import type { GuildRepository, Random } from '../ports.ts';

const EVENT_CHANCE = 0.4;

export type Moment = { kind: 'talk'; home: Household } | { kind: 'event'; home: Household; event: ActiveEvent };

/** Now and then, something new waits for whoever uses the pet next. */
export class Happen {
  constructor(private readonly households: Households, private readonly guilds: GuildRepository, private readonly random: Random) {}

  /** Call after someone used a pet. Returns null most of the time. */
  async ifDue(ref: HomeRef, actor: Actor, now: number): Promise<Moment | null> {
    if (!(await this.guilds.find(actor.guildId)).momentsEnabled) return null;
    const result = await this.households.open<Moment | null>(ref, actor, now, async (home) => {
      const { pet } = home;
      if (home.isAway(now) || !pet.isMomentDue(now)) return null;
      pet.momentHappened(now, this.random());
      const calm = pet.ranAway || pet.state === 'asleep';
      const moment: Moment = !calm && this.random() < EVENT_CHANCE ? this.event(home, now) : { kind: 'talk', home };
      await home.save();
      return moment;
    });
    return result && 'home' in result ? result : null;
  }

  /** For testing: starts an event at once. */
  force(ref: HomeRef, actor: Actor, now: number): Promise<Moment | Unavailable> {
    return this.households.open<Moment>(ref, actor, now, async (home) => {
      const moment = this.event(home, now);
      await home.save();
      return moment;
    });
  }

  private event(home: Household, now: number): Moment {
    const tet = isTet(now);
    const events = eventsFor(tet);
    // In the season, the lion dance comes half of the time.
    const id = tet && this.random() < 0.5 ? 'lionDance' : events[Math.floor(this.random() * events.length)]!;
    return { kind: 'event', home, event: home.pet.startEvent(id, home.coaxersNeeded, now) };
  }
}
