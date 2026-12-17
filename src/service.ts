import {
  ACTIONS, advance, applyAction, channelNameFor, coax, newStats, refusalFor, stageOf, stateOf,
  type Action, type Refusal, type Stage, type Stats,
} from './game.ts';
import type { Pet, Store } from './store.ts';

const RENAME_INTERVAL = 10 * 60_000;

export type CareResult =
  | { kind: 'done'; pet: Pet; evolvedTo: Stage | null }
  | { kind: 'refused'; reason: Refusal }
  | { kind: 'cooldown'; readyAt: number }
  | { kind: 'noPet' };

export type CoaxResult = { kind: 'returned' | 'waiting' | 'alreadyAsked' | 'notAway'; pet: Pet } | { kind: 'noPet' };

export class PetService {
  private readonly queues = new Map<string, Promise<unknown>>();

  constructor(private readonly store: Store) {}

  /** Runs tasks for one server one at a time, so simultaneous clicks cannot overwrite each other. */
  private serialize<T>(guildId: string, task: () => Promise<T>): Promise<T> {
    const previous = this.queues.get(guildId) ?? Promise.resolve();
    const result = previous.then(task);
    const tail = result.catch(() => {}).then(() => {
      if (this.queues.get(guildId) === tail) this.queues.delete(guildId);
    });
    this.queues.set(guildId, tail);
    return result;
  }

  /** The pet with its stats brought up to `now`. */
  async getPet(guildId: string, now: number): Promise<Pet | null> {
    const pet = await this.store.getPet(guildId);
    return pet && { ...pet, stats: advance(pet.stats, now) };
  }

  async adopt(guildId: string, name: string, channelId: string, coaxersNeeded: number, now: number): Promise<Pet | null> {
    const pet: Pet = {
      _id: guildId, name, channelId, coaxersNeeded, stats: newStats(now), channelName: null, renamedAt: 0,
    };
    return (await this.store.createPet(pet)) ? pet : null;
  }

  /** Gives an existing pet a new home after its channel was deleted. */
  moveTo(guildId: string, channelId: string): Promise<void> {
    return this.store.updatePet(guildId, { channelId, channelName: null, renamedAt: 0 });
  }

  rename(guildId: string, name: string): Promise<void> {
    return this.store.updatePet(guildId, { name });
  }

  top(guildId: string) {
    return this.store.topCaretakers(guildId, 10);
  }

  care(guildId: string, userId: string, action: Action, now: number): Promise<CareResult> {
    return this.serialize(guildId, async () => {
      const pet = await this.getPet(guildId, now);
      if (!pet) return { kind: 'noPet' };

      const reason = refusalFor(pet.stats, action);
      if (reason) return { kind: 'refused', reason };

      const { xp, cooldown } = ACTIONS[action];
      const readyAt = await this.store.claim({ guildId, userId, action, xp, cooldown, now });
      if (readyAt !== null) return { kind: 'cooldown', readyAt };

      const stats = applyAction(pet.stats, action);
      await this.store.updatePet(guildId, { stats });
      const stage = stageOf(stats.xp);
      return { kind: 'done', pet: { ...pet, stats }, evolvedTo: stage === stageOf(pet.stats.xp) ? null : stage };
    });
  }

  coax(guildId: string, userId: string, now: number): Promise<CoaxResult> {
    return this.serialize(guildId, async () => {
      const pet = await this.getPet(guildId, now);
      if (!pet) return { kind: 'noPet' };
      if (!pet.stats.ranAway) return { kind: 'notAway', pet };
      if (pet.stats.coaxers.includes(userId)) return { kind: 'alreadyAsked', pet };

      const stats: Stats = coax(pet.stats, userId, pet.coaxersNeeded);
      await this.store.updatePet(guildId, { stats });
      return { kind: stats.ranAway ? 'waiting' : 'returned', pet: { ...pet, stats } };
    });
  }

  /** Channel renames that are due now, at most one per server every 10 minutes. */
  async dueRenames(now: number): Promise<{ pet: Pet; channelName: string }[]> {
    const pets = await this.store.listPets();
    return pets.flatMap((pet) => {
      const channelName = channelNameFor(pet.name, stateOf(advance(pet.stats, now), now));
      const due = channelName !== pet.channelName && now - pet.renamedAt >= RENAME_INTERVAL;
      return due ? [{ pet, channelName }] : [];
    });
  }

  /** Starts the 10 minute wait, before the request so that failures are not retried in a tight loop. */
  async renameStarted(guildId: string, now: number): Promise<void> {
    await this.store.updatePet(guildId, { renamedAt: now });
  }

  async renameDone(guildId: string, channelName: string): Promise<void> {
    await this.store.updatePet(guildId, { channelName });
  }
}
