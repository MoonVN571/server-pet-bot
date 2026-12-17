export const STAGES = [
  { id: 'egg', xp: 0 },
  { id: 'baby', xp: 100 },
  { id: 'teen', xp: 500 },
  { id: 'adult', xp: 2_000 },
  { id: 'legend', xp: 10_000 },
] as const;

export type Stage = (typeof STAGES)[number];
export type StageId = Stage['id'];

export const stageAt = (xp: number): Stage => STAGES.findLast((stage) => xp >= stage.xp) ?? STAGES[0];
export const stageAfter = (xp: number): Stage | undefined => STAGES.find((stage) => xp < stage.xp);
