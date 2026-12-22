/** Bầu cua tôm cá: three dice with six pictures. */
export const FACES = ['deer', 'gourd', 'rooster', 'fish', 'crab', 'shrimp'] as const;
export type Face = (typeof FACES)[number];
export const isFace = (value: string | undefined): value is Face => FACES.includes(value as Face);

export const BETS = [10, 50, 100] as const;
export type Bet = (typeof BETS)[number];
export const isBet = (value: number): value is Bet => BETS.includes(value as Bet);

/** Rolls per person, pet and day, so the fund cannot be lost in one sitting. */
export const ROLLS_PER_DAY = 20;

/** What one person may lose of a shared fund in a day, after counting what they won. Bigger purchases need the other one's consent too. */
export const SHARED_LOSS_PER_DAY = 200;

/** The coins won or lost: the bet for each die showing the face, or the bet lost when none does. */
export function settle(face: Face, bet: Bet, roll: readonly Face[]): number {
  const hits = roll.filter((die) => die === face).length;
  return hits ? bet * hits : -bet;
}

/** `rolls` are three numbers from 0 to 1. */
export const throwDice = (rolls: readonly number[]): Face[] => rolls.map((roll) => FACES[Math.min(5, Math.floor(roll * 6))]!);
