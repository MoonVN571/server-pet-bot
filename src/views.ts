import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, escapeMarkdown, TimestampStyles, time,
} from 'discord.js';
import { nextStage, stageOf, stateOf, type PetState, type Stage } from './game.ts';
import type { Caretaker, Pet } from './store.ts';

export const BUTTONS = { feed: 'pet:feed', stroke: 'pet:stroke', coax: 'pet:coax' } as const;

const STATE_VIEW: Record<PetState, { label: string; line: string; color: number }> = {
  ranAway: { label: '🧳 Bỏ nhà đi', line: 'Đói quá nên xách ba lô đi rồi. Cả nhà dỗ nó về đi!', color: 0x6b7280 },
  hungry: { label: '🍽️ Đói', line: 'Bụng réo ầm ầm, ai có gì ăn không?', color: 0xef4444 },
  sulking: { label: '😤 Dỗi', line: 'Quay mặt vào tường, không thèm ăn. Vuốt ve nó trước đã.', color: 0xf59e0b },
  asleep: { label: '😴 Ngủ', line: 'Zzz... nói nhỏ thôi.', color: 0x6366f1 },
  normal: { label: '😊 Bình thường', line: 'Đang chạy lăng xăng khắp server.', color: 0x22c55e },
};

const BAR_SIZE = 10;

/** Floors so the number agrees with the state thresholds, but never shows 0 before the pet runs away. */
function stat(value: number): string {
  const shown = value > 0 ? Math.max(1, Math.floor(value)) : 0;
  const filled = Math.round((shown / 100) * BAR_SIZE);
  return `${'█'.repeat(filled)}${'░'.repeat(BAR_SIZE - filled)} ${shown}/100`;
}

export const petName = (pet: Pet) => escapeMarkdown(pet.name);

/** Expects a pet whose stats are advanced to `now`. */
export function petView(pet: Pet, now: number, note?: string) {
  const { stats } = pet;
  const state = stateOf(stats, now);
  const view = STATE_VIEW[state];
  const stage = stageOf(stats.xp);
  const next = nextStage(stats.xp);
  const xp = next ? `${stats.xp} XP, còn ${next.xp - stats.xp} XP nữa lên ${next.name}` : `${stats.xp} XP, đã max`;

  const embed = new EmbedBuilder()
    .setColor(view.color)
    .setTitle(`${stage.emoji} ${petName(pet)}`)
    .setDescription([view.line, note].filter(Boolean).join('\n\n'))
    .addFields(
      { name: 'Trạng thái', value: view.label, inline: true },
      { name: 'Giai đoạn', value: stage.name, inline: true },
      { name: 'No', value: stat(stats.fullness) },
      { name: 'Vui', value: stat(stats.happiness) },
      { name: 'Kinh nghiệm', value: xp },
    )
    .setFooter({ text: 'Pét Phường · chat nhiều cho pet mau lớn' });

  const row = new ActionRowBuilder<ButtonBuilder>();
  if (stats.ranAway) {
    embed.addFields({ name: 'Dỗ về', value: `${stats.coaxers.length}/${pet.coaxersNeeded} người` });
    row.addComponents(button(BUTTONS.coax, 'Dỗ về', '🥺', ButtonStyle.Primary));
  } else {
    row.addComponents(
      button(BUTTONS.feed, 'Cho ăn', '🍖', ButtonStyle.Success),
      button(BUTTONS.stroke, 'Vuốt ve', '🤚', ButtonStyle.Primary),
    );
  }
  return { embeds: [embed], components: [row] };
}

function button(id: string, label: string, emoji: string, style: ButtonStyle) {
  return new ButtonBuilder().setCustomId(id).setLabel(label).setEmoji(emoji).setStyle(style);
}

export function topView(pet: Pet, caretakers: Caretaker[]) {
  const medals = ['🥇', '🥈', '🥉'];
  const lines = caretakers.map((c, i) => `${medals[i] ?? `**${i + 1}.**`} <@${c.userId}>: ${c.xp} XP`);
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(0xfacc15)
        .setTitle(`Ai chăm ${petName(pet)} nhất?`)
        .setDescription(lines.join('\n') || 'Chưa ai chăm hết. Tội nghiệp.'),
    ],
  };
}

export const evolutionText = (pet: Pet, stage: Stage) =>
  `🎉 **${petName(pet)}** đã tiến hóa thành ${stage.emoji} **${stage.name}**!`;

export const cooldownText = (readyAt: number) =>
  `Từ từ thôi, bạn chăm lại được ${time(Math.ceil(readyAt / 1000), TimestampStyles.RelativeTime)}.`;

export const NO_PET = 'Server chưa có pet. Người có quyền Manage Server dùng `/nhanpet` để nhận một bé nhé.';
export const REFUSAL_TEXT = {
  ranAway: 'Pet bỏ nhà đi mất rồi, phải dỗ nó về đã.',
  sulking: 'Nó đang dỗi nên không chịu ăn. Vuốt ve cho vui lên (từ 25) rồi hãy cho ăn.',
} as const;
