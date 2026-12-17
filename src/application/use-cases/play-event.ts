import type { Guild } from '../../domain/guild.ts';
import type { Pet } from '../../domain/pet.ts';
import { EVENT_HELPER_XP, EVENT_PENALTY, PET_EVENTS, type ActiveEvent } from '../../domain/pet-event.ts';
import type { Stage } from '../../domain/stage.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { NotFound, PetFinder } from '../pet-finder.ts';
import type { CaretakerRepository, GuildRepository, PetRepository } from '../ports.ts';

export type JoinResult =
  | NotFound
  | { kind: 'closed' | 'alreadyJoined' | 'ranAway' }
  | { kind: 'joined' | 'completed'; guild: Guild; event: ActiveEvent; pet: Pet; evolvedTo: Stage | null };

export type EndedEvent = { guild: Guild; event: ActiveEvent };

/** Shared mode: enough helpers in time earn the reward. Personal mode: each helper earns it for their own pet. */
export class PlayEvent {
  constructor(
    private readonly guilds: GuildRepository,
    private readonly finder: PetFinder,
    private readonly pets: PetRepository,
    private readonly caretakers: CaretakerRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  join(guildId: string, userId: string, startedAt: number, now: number): Promise<JoinResult> {
    return this.mutex.run(guildId, async () => {
      const found = await this.finder.find(guildId, { kind: 'mine', userId }, now);
      if (found.kind === 'notSetUp') return found;
      const { guild } = found;
      if (guild.event?.startedAt !== startedAt || guild.isEventOver(now)) return { kind: 'closed' };
      if (found.kind !== 'found') return found;
      const { pet } = found;
      if (pet.ranAway) return { kind: 'ranAway' };
      if (!guild.joinEvent(userId)) return { kind: 'alreadyJoined' };

      const event: ActiveEvent = structuredClone(guild.event);
      const completed = event.goal !== null && event.helpers.length >= event.goal;
      if (completed) guild.endEvent();
      // Saved first, so a failure afterwards can lose a reward but never grant it twice.
      await this.guilds.save(guild);

      let evolvedTo: Stage | null = null;
      if (completed || event.goal === null) {
        evolvedTo = pet.apply(PET_EVENTS[event.id].reward);
        await this.pets.save(pet);
      }
      if (completed) await this.caretakers.credit(guildId, event.helpers, EVENT_HELPER_XP);
      return { kind: completed ? 'completed' : 'joined', guild, event, pet, evolvedTo };
    });
  }

  attachMessage(guildId: string, startedAt: number, messageId: string): Promise<void> {
    return this.mutex.run(guildId, async () => {
      const guild = await this.guilds.find(guildId);
      if (!guild) return;
      guild.eventPosted(startedAt, messageId);
      await this.guilds.save(guild);
    });
  }

  /** Closes an event whose time is up, or returns null. */
  endIfOver(guildId: string, now: number): Promise<EndedEvent | null> {
    return this.mutex.run(guildId, async () => {
      const guild = await this.guilds.find(guildId);
      if (!guild?.event || !guild.isEventOver(now)) return null;
      const event: ActiveEvent = structuredClone(guild.event);
      guild.endEvent();
      await this.guilds.save(guild);

      if (event.goal !== null && event.messageId !== null) {
        const found = await this.finder.find(guildId, { kind: 'shared' }, now);
        if (found.kind === 'found' && !found.pet.ranAway) {
          found.pet.apply(EVENT_PENALTY);
          await this.pets.save(found.pet);
        }
      }
      return { guild, event };
    });
  }
}
