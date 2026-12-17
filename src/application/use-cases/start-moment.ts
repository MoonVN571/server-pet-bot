import type { Guild } from '../../domain/guild.ts';
import type { Pet } from '../../domain/pet.ts';
import { PET_EVENT_IDS, type ActiveEvent } from '../../domain/pet-event.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { GuildRepository, PetRepository, Random } from '../ports.ts';

const EVENT_CHANCE = 0.4;

export type Moment =
  | { kind: 'talk'; guild: Guild; pets: Pet[] }
  | { kind: 'event'; guild: Guild; event: ActiveEvent };

export type ManualEventResult =
  | Extract<Moment, { kind: 'event' }>
  | { kind: 'notSetUp' | 'noPet' | 'busy' }
  | { kind: 'tooSoon'; readyAt: number };

/** Something happens on its own: the pet says something, or an event starts. */
export class StartMoment {
  constructor(
    private readonly guilds: GuildRepository,
    private readonly pets: PetRepository,
    private readonly mutex: KeyedMutex,
    private readonly random: Random,
  ) {}

  /** Called by the scheduler; returns null when nothing should happen yet. */
  ifDue(guildId: string, lastChatAt: number, now: number): Promise<Moment | null> {
    return this.mutex.run(guildId, async () => {
      const guild = await this.guilds.find(guildId);
      if (!guild?.isMomentDue(now, lastChatAt)) return null;
      const pets = await this.castOf(guild, now);
      const [star] = pets;
      if (!star) return null;

      guild.momentHappened(now, this.random());
      const moment: Moment = !star.ranAway && this.random() < EVENT_CHANCE
        ? { kind: 'event', guild, event: this.startEvent(guild, star, now) }
        : { kind: 'talk', guild, pets };
      await this.guilds.save(guild);
      return moment;
    });
  }

  /** Called by an admin, ignoring the schedule. */
  eventNow(guildId: string, now: number): Promise<ManualEventResult> {
    return this.mutex.run(guildId, async () => {
      const guild = await this.guilds.find(guildId);
      if (!guild) return { kind: 'notSetUp' };
      if (guild.event) return { kind: 'busy' };
      if (now < guild.manualEventAt) return { kind: 'tooSoon', readyAt: guild.manualEventAt };
      const star = (await this.castOf(guild, now)).find((pet) => !pet.ranAway);
      if (!star) return { kind: 'noPet' };
      const event = this.startEvent(guild, star, now);
      await this.guilds.save(guild);
      return { kind: 'event', guild, event };
    });
  }

  private async castOf(guild: Guild, now: number): Promise<Pet[]> {
    const shared = guild.mode === 'shared';
    const pets = shared ? [await this.pets.find(guild.petIdFor(null))] : await this.pets.sampleOwned(guild.id, 2);
    return pets.flatMap((pet) => {
      pet?.advanceTo(now, guild.pauses);
      return pet ?? [];
    });
  }

  private startEvent(guild: Guild, star: Pet, now: number): ActiveEvent {
    const id = PET_EVENT_IDS[Math.floor(this.random() * PET_EVENT_IDS.length)]!;
    return guild.startEvent(id, star.name, now);
  }
}
