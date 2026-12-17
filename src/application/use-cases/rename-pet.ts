import { Pet } from '../../domain/pet.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';

export type RenameResult = Unavailable | { kind: 'invalidName' | 'forbidden' } | { kind: 'renamed'; home: Household; oldName: string };

export class RenamePet {
  constructor(private readonly households: Households) {}

  /** The server pet belongs to everyone, so only managers may rename it. */
  async execute(ref: HomeRef, actor: Actor, rawName: string, now: number): Promise<RenameResult> {
    const name = Pet.parseName(rawName);
    if (!name) return { kind: 'invalidName' };
    if (ref === 'server' && !actor.canManage) return { kind: 'forbidden' };
    return this.households.open<RenameResult>(ref, actor, now, async (home) => {
      const oldName = home.pet.name;
      home.pet.rename(name);
      home.note('rename', now, 0, name);
      await home.save();
      return { kind: 'renamed', home, oldName };
    });
  }
}
