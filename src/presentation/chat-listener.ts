import type { Message } from 'discord.js';
import type { Couples } from '../application/couples.ts';
import type { CareForPet } from '../application/use-cases/care-for-pet.ts';
import { CARE_ACTIONS } from '../domain/pet.ts';

const MAX_REMEMBERED = 5_000;

/** Turns chat activity into care, for the couple pet and the server pet. It counts messages and ignores what they say. */
export class ChatListener {
  /** Skips database work for people who chatted within the cooldown. */
  private readonly recentChats = new Map<string, number>();

  constructor(private readonly care: CareForPet, private readonly couples: Couples) {}

  async onMessage(message: Message): Promise<void> {
    if (!message.inGuild() || message.author.bot || message.webhookId || message.system) return;
    const { guildId, author } = message;
    const now = Date.now();
    const key = `${guildId}:${author.id}`;
    if (now - (this.recentChats.get(key) ?? 0) < CARE_ACTIONS.chat.cooldown) return;
    this.recentChats.set(key, now);
    if (this.recentChats.size > MAX_REMEMBERED) this.forgetOldChats(now);

    const actor = { guildId, userId: author.id, canManage: false };
    const couple = await this.couples.of(author.id, now);
    const fed = couple?.phase === 'raising' ? await this.care.execute({ coupleId: couple.id }, actor, 'chat', now) : null;
    await this.care.execute('server', actor, 'chat', now, fed?.kind !== 'done');
  }

  private forgetOldChats(now: number): void {
    for (const [key, at] of this.recentChats) if (now - at >= CARE_ACTIONS.chat.cooldown) this.recentChats.delete(key);
  }
}
