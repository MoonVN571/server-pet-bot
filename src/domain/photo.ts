import type { TripHours } from './journey.ts';
import type { PlaceId, SouvenirId } from './places.ts';
import type { Species } from './species.ts';
import type { StageId } from './stage.ts';
import type { Outfit } from './wardrobe.ts';

/** A page of the album: what is needed to draw the picture again, not the picture itself. */
export interface Photo {
  coupleId: string;
  /** Counts the trips of a couple, starting at 1. */
  number: number;
  place: PlaceId;
  hours: TripHours;
  takenAt: number;
  name: string;
  species: Species;
  stage: StageId;
  outfit: Outfit;
  gifts: SouvenirId[];
}
