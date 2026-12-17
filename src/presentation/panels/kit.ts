import {
  ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, ContainerBuilder, escapeMarkdown, MediaGalleryBuilder,
  MediaGalleryItemBuilder, SeparatorBuilder, StringSelectMenuBuilder, TextDisplayBuilder, time, TimestampStyles,
} from 'discord.js';
import { isAsleepAt } from '../../domain/calendar.ts';
import { HOME_PARTS } from '../../domain/home.ts';
import type { Pet } from '../../domain/pet.ts';
import { stageAfter } from '../../domain/stage.ts';
import type { Outfit } from '../../domain/wardrobe.ts';
import type { HomeLevels } from '../art/home.ts';
import type { IconId } from '../art/icons.ts';
import { renderPetCard } from '../art/pet-card.ts';
import type { EmojiBook } from '../emoji-book.ts';

/** A Components V2 message body. */
export interface View {
  components: ContainerBuilder[];
  files: AttachmentBuilder[];
}

export const ACCENT = { red: 0xc63d2c, gold: 0xe3a32c, leaf: 0x4c7a5a, stone: 0x9aa39b, copper: 0xb9703f } as const;
const CARD_FILE = 'pet.png';

export const petName = (pet: { name: string }) => escapeMarkdown(pet.name);
export const relative = (at: number) => time(Math.ceil(at / 1000), TimestampStyles.RelativeTime);

/** Small building blocks shared by every panel, so they all look alike. */
export class PanelKit {
  constructor(private readonly emojis: EmojiBook) {}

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

  /** A picture that is not about one pet. */
  image(data: Buffer, alt: string) {
    return {
      file: new AttachmentBuilder(data, { name: CARD_FILE, description: alt }),
      gallery: new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${CARD_FILE}`).setDescription(alt)),
    };
  }

  /** The picture of a pet, and the gallery that shows it. `outfit` allows trying on other items. */
  picture(pet: Pet, now: number, alt: string, outfit: Readonly<Outfit> = pet.outfit) {
    const next = stageAfter(pet.xp);
    const image = renderPetCard({
      species: pet.species,
      stage: pet.stage.id,
      state: pet.state,
      night: isAsleepAt(now),
      fullness: pet.fullness,
      happiness: pet.happiness,
      progress: next ? (pet.xp - pet.stage.xp) / (next.xp - pet.stage.xp) : 1,
      home: Object.fromEntries(HOME_PARTS.map((part) => [part, pet.home[part].level])) as HomeLevels,
      outfit,
    });
    return this.image(image, alt);
  }
}
