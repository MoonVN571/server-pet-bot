import { Readable } from 'node:stream';
import {
  ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, ContainerBuilder, escapeMarkdown, MediaGalleryBuilder,
  MediaGalleryItemBuilder, SeparatorBuilder, StringSelectMenuBuilder, TextDisplayBuilder, time, TimestampStyles,
} from 'discord.js';
import { isAsleepAt } from '../../domain/calendar.ts';
import { HOME_PARTS } from '../../domain/home.ts';
import type { Trip } from '../../domain/journey.ts';
import type { Pet } from '../../domain/pet.ts';
import { isTet } from '../../domain/season.ts';
import { stageAfter } from '../../domain/stage.ts';
import type { Outfit } from '../../domain/wardrobe.ts';
import type { HomeLevels } from '../art/home.ts';
import type { IconId } from '../art/icons.ts';
import type { ArtJob } from '../art/jobs.ts';
import type { CardData, Reaction } from '../art/pet-card.ts';
import type { Studio } from '../art/studio.ts';
import type { EmojiBook } from '../emoji-book.ts';

/** A Components V2 message body. */
export interface View {
  components: ContainerBuilder[];
  files: AttachmentBuilder[];
}

export const ACCENT = { red: 0xc63d2c, gold: 0xe3a32c, leaf: 0x4c7a5a, stone: 0x9aa39b, copper: 0xb9703f } as const;

export const petName = (pet: { name: string }) => escapeMarkdown(pet.name);
export const relative = (at: number) => time(Math.ceil(at / 1000), TimestampStyles.RelativeTime);

/** Small building blocks shared by every panel, so they all look alike. */
export class PanelKit {
  constructor(private readonly emojis: EmojiBook, private readonly studio: Studio) {}

  icon(id: IconId): string {
    return this.emojis.get(id);
  }

  coins(amount: number): string {
    return `${amount} ${this.icon('lostCoin')}`;
  }

  container(accent: number, ...texts: (string | undefined)[]): ContainerBuilder {
    const container = new ContainerBuilder().setAccentColor(accent);
    const text = texts.filter(Boolean).join('\n');
    return text ? container.addTextDisplayComponents(this.text(text)) : container;
  }

  text(content: string): TextDisplayBuilder {
    return new TextDisplayBuilder().setContent(content);
  }

  line(): SeparatorBuilder {
    return new SeparatorBuilder().setDivider(true);
  }

  button(id: string, label: string, icon: IconId | null, style = ButtonStyle.Secondary, disabled = false): ButtonBuilder {
    const button = new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style).setDisabled(disabled);
    return icon ? button.setEmoji(this.icon(icon)) : button;
  }

  buttons(...buttons: ButtonBuilder[]): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(buttons);
  }

  menu(id: string, placeholder: string, options: { value: string; label: string; description?: string; icon?: IconId; selected?: boolean }[]) {
    const menu = new StringSelectMenuBuilder().setCustomId(id).setPlaceholder(placeholder).addOptions(
      options.map(({ value, label, description, icon, selected }) => ({
        value, label, default: selected ?? false,
        ...(description ? { description } : {}), ...(icon ? { emoji: this.icon(icon) } : {}),
      })),
    );
    return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
  }

  /** A picture that is drawn in the background, once discord.js reads it to send the message. */
  image(job: ArtJob, alt: string, name = 'picture.png') {
    const { studio } = this;
    const data = Readable.from((async function* () { yield await studio.render(job); })());
    return {
      file: new AttachmentBuilder(data, { name, description: alt }),
      gallery: new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${name}`).setDescription(alt)),
    };
  }

  /** The pet, alive. `reaction` shows what someone just did. */
  animation(pet: Pet, now: number, alt: string, reaction?: Reaction, trip?: Readonly<Trip> | null) {
    const card = this.cardOf(pet, now, pet.outfit);
    // Away from home it looks the way it left.
    if (trip) Object.assign(card, { place: trip.place, species: trip.species, stage: trip.stage, outfit: { ...trip.outfit }, tet: false });
    return this.image({ kind: 'animation', card, reaction }, alt, 'pet.gif');
  }

  /** A still picture, for pages where people compare things. `outfit` allows trying on other items. */
  picture(pet: Pet, now: number, alt: string, outfit: Readonly<Outfit> = pet.outfit) {
    return this.image({ kind: 'card', card: this.cardOf(pet, now, outfit) }, alt);
  }

  private cardOf(pet: Pet, now: number, outfit: Readonly<Outfit>): CardData {
    const next = stageAfter(pet.xp);
    return {
      species: pet.species,
      stage: pet.stage.id,
      state: pet.state,
      night: isAsleepAt(now),
      tet: isTet(now),
      // Rounded to what the eye can see, so nearly equal cards share one picture.
      fullness: Math.round(pet.fullness),
      happiness: Math.round(pet.happiness),
      progress: next ? Math.round(((pet.xp - pet.stage.xp) / (next.xp - pet.stage.xp)) * 100) / 100 : 1,
      home: Object.fromEntries(HOME_PARTS.map((part) => [part, pet.home[part].level])) as HomeLevels,
      outfit: { ...outfit },
    };
  }
}
