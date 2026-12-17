import type { ChatInputCommandInteraction } from 'discord.js';
import type { PetFinder } from '../../application/pet-finder.ts';
import type { Command } from '../contracts.ts';
import { adoptPanel } from '../panels/adopt-panel.ts';
import type { PanelKit } from '../panels/kit.ts';
import { petPanel } from '../panels/pet-panel.ts';
import { notFoundText, privateMessages, showPrivately, showPublicly, whisper } from '../replies.ts';
import { command, localize } from './builder.ts';

export class PetCommand implements Command {
  readonly definition = command({ en: 'pet', vi: 'pet' }, { en: 'Open the pet panel', vi: 'Mở bảng điều khiển pet' })
    .addUserOption((o) =>
      localize(o, { en: 'member', vi: 'nguoi' }, { en: 'Visit the pet of another member (personal mode)', vi: 'Ghé thăm pet của người khác (chế độ nuôi riêng)' }))
    .toJSON();

  constructor(private readonly finder: PetFinder, private readonly kit: PanelKit) {}

  async execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
    const now = Date.now();
    const t = privateMessages(interaction);
    const userId = interaction.options.getUser('member')?.id ?? interaction.user.id;
    const isOwn = userId === interaction.user.id;
    const result = await this.finder.find(interaction.guildId, { kind: 'mine', userId }, now);
    if (result.kind === 'found') return showPublicly(interaction, petPanel(this.kit, result.guild, result.pet, now));
    if (result.kind === 'noPet' && result.guild.mode === 'personal' && isOwn) return showPrivately(interaction, adoptPanel(this.kit, t));
    await whisper(interaction, notFoundText(t, result, !isOwn));
  }
}
