import type { Couple } from '../domain/couple.ts';
import type { Pet } from '../domain/pet.ts';
import { coupleKey, type KeyedMutex } from './keyed-mutex.ts';
import type { CoupleRepository, PetRepository } from './ports.ts';

/** Looks up the couple a person is in, and closes it once the week to change their minds is over. */
export class Couples {
  constructor(
    private readonly couples: CoupleRepository,
    private readonly pets: PetRepository,
    private readonly mutex: KeyedMutex,
  ) {}

  async of(userId: string, now: number): Promise<Couple | null> {
    const couple = await this.couples.findOpen(userId);
    if (!couple?.isOver(now)) return couple;
    await this.change(couple.id, async (fresh) => { if (fresh.isOver(now)) fresh.end(); });
    return null;
  }

  async petOf(couple: Couple, now: number): Promise<Pet | null> {
    const pet = await this.pets.find(couple.id);
    pet?.advanceTo(now, couple.pauses);
    return pet;
  }

  /** Changes and saves a couple while it is locked. */
  change<T>(coupleId: string, task: (couple: Couple) => Promise<T>): Promise<T | null> {
    return this.mutex.run([coupleKey(coupleId)], async () => {
      const couple = await this.couples.find(coupleId);
      if (!couple) return null;
      const result = await task(couple);
      await this.couples.save(couple);
      return result;
    });
  }
}
