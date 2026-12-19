import type { BondNews } from '../../domain/bond.ts';
import { CARE_ACTIONS, type CareAction, type Refusal } from '../../domain/pet.ts';
import type { Stage } from '../../domain/stage.ts';
import type { Actor, Household, Households, HomeRef, Unavailable } from '../households.ts';

export type CareResult =
  | Unavailable
  | { kind: 'refused'; home: Household; reason: Refusal }
  | { kind: 'cooldown'; home: Household; readyAt: number }
  | { kind: 'done'; home: Household; coins: number; together: boolean; evolvedTo: Stage | null; bond: BondNews | null };

export class CareForPet {
  constructor(private readonly households: Households) {}

  /** A chat can feed two pets at once; `countsForQuests` keeps it from counting twice. */
  execute(ref: HomeRef, actor: Actor, action: CareAction, now: number, countsForQuests = true): Promise<CareResult> {
    return this.households.open<CareResult>(ref, actor, now, async (home) => {
      const { pet, user } = home;
      const reason = pet.refusalFor(action);
      if (reason) return { kind: 'refused', home, reason };

      const rules = CARE_ACTIONS[action];
      const readyAt = home.cooldowns.readyAt(action, rules.cooldown, now);
      if (readyAt !== null) return { kind: 'cooldown', home, readyAt };
      home.cooldowns.start(action, now);

      const bonus = action === 'chat' ? 0 : home.togetherBonus(now);
      const effect = pet.effectOf(action);
      effect.xp = Math.round(effect.xp * (1 + bonus));
      const coins = Math.round(rules.coins * (1 + bonus));

      home.earn(coins);
      home.gainXp(effect);
      if (countsForQuests) user.record(action, now);
      home.note(action, now, effect.xp);
      const bond = action === 'chat' ? null : home.bondAfterCare(now, bonus > 0);
      const evolvedTo = pet.apply(effect);
      if (evolvedTo) home.note('evolved', now, 0, evolvedTo.id);
      await home.save();
      return { kind: 'done', home, coins, together: bonus > 0, evolvedTo, bond };
    });
  }
}
