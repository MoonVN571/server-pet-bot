import type { Message } from 'discord.js';
import type { CareForPet } from '../application/use-cases/care-for-pet.ts';
import { CARE_ACTIONS } from '../domain/pet.ts';
import type { PanelKit } from './panels/kit.ts';
import { evolutionText } from './panels/pet-panel.ts';
import type { PetChannel } from './pet-channel.ts';

/** Turns chat activity into care. It counts messages and never reads their content. */
export class ChatListener {
  /** Skips database work for members who chatted within the cooldown. */
  private readonly recentChats = new Map<string, number>();
  private readonly lastChats = new Map<string, number>();

  constructor(private readonly care: CareForPet, private readonly kit: PanelKit, private readonly channel: PetChannel) {}

  lastChatAt(guildId: string): number {
    return this.lastChats.get(guildId) ?? 0;
  }

  forgetOldChats(now: number): void {
    for (const [key, at] of this.recentChats) if (now - at >= CARE_ACTIONS.chat.cooldown) this.recentChats.delete(key);
  }

  async onMessage(message: Message): Promise<void> {
    if (!message.inGuild() || message.author.bot || message.webhookId || message.system) return;
    const { guildId, author } = message;
    const now = Date.now();
    this.lastChats.set(guildId, now);
    const key = `${guildId}:${author.id}`;
    if (now - (this.recentChats.get(key) ?? 0) < CARE_ACTIONS.chat.cooldown) return;
    this.recentChats.set(key, now);

    const result = await this.care.execute(guildId, author.id, { kind: 'mine', userId: author.id }, 'chat', now);
    if (result.kind === 'done' && result.evolvedTo) {
      await this.channel.send(result.guild, evolutionText(this.kit, result.guild, result.pet));
    }
  }
}
