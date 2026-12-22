import { renderGarden, renderLineup, renderPetCard, renderPetGif, type CardData, type Reaction, type RestingPet } from './pet-card.ts';

/** Everything the bot draws while it runs, as plain data that can travel to another thread. */
export type ArtJob =
  | { kind: 'card'; card: CardData }
  | { kind: 'animation'; card: CardData; reaction?: Reaction | undefined }
  | { kind: 'lineup' }
  | { kind: 'garden'; pets: RestingPet[] };

export function draw(job: ArtJob): Buffer {
  switch (job.kind) {
    case 'card': return renderPetCard(job.card);
    case 'animation': return renderPetGif(job.card, job.reaction);
    case 'lineup': return renderLineup();
    case 'garden': return renderGarden(job.pets);
  }
}
