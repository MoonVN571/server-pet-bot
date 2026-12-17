import {
  ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, escapeMarkdown, time, TimestampStyles, userMention,
} from 'discord.js';
import type { Leaderboard } from '../application/use-cases/get-leaderboard.ts';
import { isAsleepAt } from '../domain/calendar.ts';
import type { Guild } from '../domain/guild.ts';
import type { Effect, Pet, PetState } from '../domain/pet.ts';
import { EVENT_DURATION, PET_EVENTS, type ActiveEvent } from '../domain/pet-event.ts';
import { stageAfter } from '../domain/stage.ts';
import { renderPetCard } from './art/pet-card.ts';
import type { EmojiBook } from './emoji-book.ts';
import { LANGUAGE_NAMES, messagesIn } from './i18n/index.ts';

const STATE_COLORS: Record<PetState, number> = {
  normal: 0x4c7a5a, hungry: 0xe3a32c, sulking: 0xc63d2c, asleep: 0x87938f, ranAway: 0x2a1b18,
};
const EVENT_COLOR = 0xb9703f;
const CARD_FILE = 'pet.png';

export const petName = (pet: { name: string }) => escapeMarkdown(pet.name);
export const relative = (at: number) => time(Math.ceil(at / 1000), TimestampStyles.RelativeTime);

/** Floors so numbers agree with the mood thresholds, but never shows 0 before the pet runs away. */
const points = (value: number) => (value > 0 ? Math.max(1, Math.floor(value)) : 0);

/** Builds Discord messages. It only reads the domain objects and never changes them. */
export class Views {
  constructor(private readonly emojis: EmojiBook) {}

  /** `pet` must already be up to date. */
  petCard(guild: Guild, pet: Pet, now: number, note?: string) {
    const t = messagesIn(guild.language);
    const e = this.emojis;
    const { state, stage } = pet;
    const next = stageAfter(pet.xp);

    const embed = new EmbedBuilder()
      .setColor(STATE_COLORS[state])
      .setTitle(`${e.get(stage.id)} ${petName(pet)}`)
      .setDescription([t.states[state].line, note].filter(Boolean).join('\n\n'))
      .addFields(
        { name: t.card.state, value: `${e.get(state)} ${t.states[state].label}`, inline: true },
        { name: t.card.stage, value: t.stages[stage.id], inline: true },
      );
    if (pet.ownerId) embed.addFields({ name: t.card.owner, value: userMention(pet.ownerId), inline: true });
    embed.addFields(
      { name: t.card.fullness, value: `${e.get('bowl')} ${points(pet.fullness)}/100`, inline: true },
      { name: t.card.happiness, value: `${e.get('heart')} ${points(pet.happiness)}/100`, inline: true },
      { name: t.card.xp, value: `${e.get('xp')} ${next ? t.card.xpToNext(pet.xp, next.xp - pet.xp, t.stages[next.id]) : t.card.xpMax(pet.xp)}` },
    );
    if (pet.ranAway) embed.addFields({ name: t.card.coaxers, value: t.card.people(pet.coaxers.length, guild.coaxersNeeded) });

    const image = renderPetCard({
      stage: stage.id,
      state,
      night: isAsleepAt(now),
      fullness: pet.fullness,
      happiness: pet.happiness,
      progress: next ? (pet.xp - stage.xp) / (next.xp - stage.xp) : 1,
    });
    embed.setImage(`attachment://${CARD_FILE}`).setFooter({ text: t.card.footer });

    const target = pet.ownerId ?? 'shared';
    const buttons = pet.ranAway
      ? [this.button(`coax:${target}`, t.buttons.coax, e.get('heart'), ButtonStyle.Primary)]
      : [
          this.button(`care:feed:${target}`, t.buttons.feed, e.get('bowl'), ButtonStyle.Success),
          this.button(`care:stroke:${target}`, t.buttons.stroke, e.get('hand'), ButtonStyle.Primary),
        ];
    return { embeds: [embed], components: [this.row(...buttons)], files: [new AttachmentBuilder(image, { name: CARD_FILE })] };
  }

  evolution(guild: Guild, pet: Pet) {
    const t = messagesIn(guild.language);
    const owner = pet.ownerId ? ` ${userMention(pet.ownerId)}` : '';
    return `${this.emojis.get(pet.stage.id)} ${t.care.evolved(petName(pet), t.stages[pet.stage.id])}${owner}`;
  }

  settings(guild: Guild, hints: string[]) {
    const t = messagesIn(guild.language);
    const { coaxersNeeded } = guild.toSnapshot();
    return {
      embeds: [
        new EmbedBuilder().setColor(STATE_COLORS.normal).setTitle(t.setup.title).setDescription(hints.join('\n\n') || null).addFields(
          { name: t.setup.channel, value: `<#${guild.channelId}>` },
          { name: t.setup.mode, value: t.setup.modes[guild.mode] },
          { name: t.setup.language, value: LANGUAGE_NAMES[guild.language], inline: true },
          { name: t.setup.moments, value: guild.momentsEnabled ? t.setup.on : t.setup.off, inline: true },
          ...(guild.mode === 'shared' ? [{ name: t.setup.coaxers, value: String(coaxersNeeded) }] : []),
        ),
      ],
    };
  }

  leaderboard(board: Exclude<Leaderboard, { kind: 'notSetUp' }>) {
    const t = messagesIn(board.guild.language);
    const medals = [this.emojis.get('first'), this.emojis.get('second'), this.emojis.get('third')];
    const rows = board.kind === 'caretakers'
      ? board.scores.map(({ userId, xp }) => `${userMention(userId)}: ${xp} XP`)
      : board.pets.map((pet) => `${this.emojis.get(pet.stage.id)} **${petName(pet)}** (${userMention(pet.ownerId!)}): ${pet.xp} XP`);
    const lines = rows.map((row, i) => `${medals[i] ?? `**${i + 1}.**`} ${row}`);
    return {
      embeds: [
        new EmbedBuilder().setColor(STATE_COLORS.hungry)
          .setTitle(board.kind === 'caretakers' ? t.leaderboard.caretakers : t.leaderboard.pets)
          .setDescription(lines.join('\n') || t.leaderboard.empty),
      ],
    };
  }

  /** `star` is the pet named in the story; `outcome` is set once the event is over. */
  event(guild: Guild, event: ActiveEvent, star: { name: string } | null, outcome?: string) {
    const t = messagesIn(guild.language);
    const { title, text } = t.events[event.id];
    const rule = event.goal === null ? t.event.personalRule : t.event.sharedRule(event.goal);
    const story = star ? text(petName(star)) : null;
    const embed = new EmbedBuilder()
      .setColor(EVENT_COLOR)
      .setTitle(`${this.emojis.get(event.id)} ${title}`)
      .setDescription([story, outcome ?? rule].filter(Boolean).join('\n\n'))
      .addFields({ name: t.event.helpers, value: helperList(event.helpers) || t.event.nobody });
    if (!outcome) embed.addFields({ name: t.event.ends, value: relative(event.startedAt + EVENT_DURATION) });
    return {
      embeds: [embed],
      components: outcome ? [] : [this.row(this.button(`event:${event.startedAt}`, t.buttons.help, this.emojis.get('hand'), ButtonStyle.Primary))],
    };
  }

  /** For example "+15 happiness, +15 XP", written with icons so it reads the same in every language. */
  reward(event: ActiveEvent): string {
    const { fullness, happiness, xp }: Effect = PET_EVENTS[event.id].reward;
    const parts = [[fullness, 'bowl'], [happiness, 'heart'], [xp, 'xp']] as const;
    return parts.filter(([amount]) => amount > 0).map(([amount, icon]) => `+${amount} ${this.emojis.get(icon)}`).join(' ');
  }

  private button(id: string, label: string, emoji: string, style: ButtonStyle) {
    return new ButtonBuilder().setCustomId(id).setLabel(label).setEmoji(emoji).setStyle(style);
  }

  private row(...buttons: ButtonBuilder[]) {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(buttons);
  }
}

/** Keeps the field within Discord's 1024 character limit. */
function helperList(helpers: readonly string[]): string {
  const shown = helpers.slice(0, 20).map(userMention).join(' ');
  return helpers.length > 20 ? `${shown} +${helpers.length - 20}` : shown;
}
