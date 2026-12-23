import { createHash } from 'node:crypto';
import type { ClientApplication } from 'discord.js';
import { ICON_IDS, renderIcon, type IconId } from './art/icons.ts';

/** Shown until the custom set is uploaded, or if uploading fails. */
const FALLBACK: Record<IconId, string> = {
  dog: '🐶', cat: '🐱', buffalo: '🐃', carp: '🐟', rooster: '🐓',
  normal: '😊', hungry: '🤤', sulking: '😤', asleep: '😴', ranAway: '🧳',
  bowl: '🍚', deer: '🦌', gourd: '🍐', crab: '🦀', shrimp: '🦐', lionDance: '🦁', aoDai: '👘', redEnvelope: '🧧', banhChung: '🟩', streak: '🔥', gift: '🎁', shuttlecock: '🏸', spinningTop: '🪀', rattanBall: '⚽', hand: '🤚', heart: '❤️', xp: '🔔',
  gate: '⛩️', wardrobe: '👕', quests: '📜', rename: '🖌️',
  conicalHat: '👒', lotusCrown: '🪷', sunglasses: '🕶️', checkScarf: '🧣', bowTie: '🎀', brocadeVest: '🦺',
  partyHat: '🥳', beanie: '🧢', helmet: '⛑️', turban: '👳', royalCrown: '👑', eyePatch: '🏴‍☠️', roundGlasses: '👓', heartGlasses: '😍',
  flowerGarland: '🌺', pearlNecklace: '📿', raincoat: '🧥', overalls: '👖', starShirt: '👕', backpack: '🎒', kite: '🪁', cape: '🦸', wings: '🪽',
  palmFan: '🪭', balloon: '🎈', milkTea: '🧋', starLantern: '🌟', hearts: '💞', blossoms: '🌼', fireflies: '✨',
  lotusLeaf: '🍃', divingMask: '🤿', woolSweater: '🧶', courtRobe: '🥻', fruitBasket: '🧺', bambooBasket: '🎍', silkLantern: '🏮', seaBubbles: '🫧',
  trip: '🎒', album: '📔',
  lotusSeeds: '🫘', lotusPod: '🪷', littleSampan: '🛶', goldenLotus: '🌼', paperLantern: '🏮', clayToy: '🪆', potteryCup: '🍵', waterLantern: '🪔',
  pineCone: '🌲', strawberryJam: '🍓', artichoke: '🥬', blueHydrangea: '💠', pineapple: '🍍', samplePole: '🎋', woodenBoat: '⛵', silverOar: '🥄',
  brocadeCloth: '🧵', bambooFlute: '🪈', chestnuts: '🌰', wildOrchid: '🌸', sesameCandy: '🍬', poemHat: '👒', paperFan: '🪭', jadeSeal: '🟢',
  seaSnail: '🐚', pebble: '🪨', whitePearl: '⚪', blackPearl: '⚫', whiteSand: '🏖️', pepper: '🫛', roseMyrtle: '🫐', messageBottle: '🍾',
  brokenVase: '🏺', lostCoin: '🪙', angryCat: '🐈', suddenRain: '🌧️', foodTruck: '🍜',
  first: '🥇', second: '🥈', third: '🥉',
};

export class EmojiBook {
  private readonly uploaded = new Map<IconId, string>();

  get(id: IconId): string {
    return this.uploaded.get(id) ?? FALLBACK[id];
  }

  /**
   * Uploads the set to the bot's own application emojis, so it works in every server.
   * The name carries a hash of the picture: unchanged icons are reused and redrawn ones replaced.
   */
  async sync(application: ClientApplication): Promise<void> {
    const existing = [...(await application.emojis.fetch()).values()];
    for (const id of ICON_IDS) {
      const image = renderIcon(id);
      const prefix = `pet_${id}_`;
      const name = prefix + createHash('sha256').update(image).digest('hex').slice(0, 8);
      const emoji = existing.find((e) => e.name === name) ?? (await application.emojis.create({ attachment: image, name }));
      this.uploaded.set(id, `<:${name}:${emoji.id}>`);
      for (const old of existing) if (old.name?.startsWith(prefix) && old.name !== name) await old.delete();
    }
  }
}
