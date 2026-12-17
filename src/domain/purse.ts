/** Anything that holds coins: a member's own purse, or the fund two people share. */
export interface Purse {
  readonly coins: number;
  earn(coins: number): void;
  /** Returns false, and takes nothing, when there are not enough coins. */
  spend(coins: number): boolean;
}
