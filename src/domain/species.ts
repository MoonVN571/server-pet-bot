export const SPECIES = ['dog', 'cat', 'buffalo', 'carp', 'rooster'] as const;
/** Species only change how a pet looks and is named. None is stronger. */
export type Species = (typeof SPECIES)[number];
export const isSpecies = (value: string | undefined): value is Species => SPECIES.includes(value as Species);
