import type { Guild } from '../../domain/guild.ts';
import { CARE_ACTIONS, type CareAction, type Pet, type Refusal } from '../../domain/pet.ts';
import type { Stage } from '../../domain/stage.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { NotFound, PetFinder, Target } from '../pet-finder.ts';
import type { CaretakerRepository, PetRepository } from '../ports.ts';

export type CareResult =
  | NotFound
  | { kind: 'refused'; guild: Guild; pet: Pet; reason: Refusal }
  | { kind: 'cooldown'; guild: Guild; pet: Pet; readyAt: number }
  | { kind: 'done'; guild: Guild; pet: Pet; evolvedTo: Stage | null };

export class CareForPet {
  constructor(
    private readonly finder: PetFinder,
    private readonly pets: PetRepository,
    private readonly caretakers: CaretakerRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  execute(guildId: string, userId: string, target: Target, action: CareAction, now: number): Promise<CareResult> {
    return this.mutex.run(guildId, async () => {
      const found = await this.finder.find(guildId, target, now);
      if (found.kind !== 'found') return found;
      const { guild, pet } = found;

      const reason = pet.refusalFor(action);
      if (reason) return { kind: 'refused', guild, pet, reason };

      const { effect, cooldown } = CARE_ACTIONS[action];
      // Caretaker XP ranks members in shared mode only; personal mode ranks the pets themselves.
      const xp = guild.mode === 'shared' ? effect.xp : 0;
      const readyAt = await this.caretakers.claim({ guildId, userId, action, cooldown, xp, now });
      if (readyAt !== null) return { kind: 'cooldown', guild, pet, readyAt };

      const evolvedTo = pet.apply(effect);
      await this.pets.save(pet);
      return { kind: 'done', guild, pet, evolvedTo };
    });
  }
}
