import type { GuildRepository } from '../application/ports.ts';
import type { Guild } from '../domain/guild.ts';
import { languageOf, messagesIn, type Messages } from './i18n/index.ts';

/** Keeps prefix and language at hand, because every single message needs the prefix. */
export class ServerSettings {
  private readonly known = new Map<string, Pick<Guild, 'prefix' | 'language'>>();

  constructor(private readonly guilds: GuildRepository) {}

  async prefixOf(guildId: string): Promise<string> {
    return (await this.of(guildId)).prefix;
  }

  /** The language for public messages: what the admins chose, or that of whoever is asking. */
  async messagesOf(guildId: string, locale: string): Promise<Messages> {
    return messagesIn((await this.of(guildId)).language ?? languageOf(locale));
  }

  /** Call after a server changed its settings. */
  remember({ id, prefix, language }: Guild): void {
    this.known.set(id, { prefix, language });
  }

  private async of(guildId: string): Promise<Pick<Guild, 'prefix' | 'language'>> {
    const known = this.known.get(guildId);
    if (known) return known;
    const guild = await this.guilds.find(guildId);
    this.remember(guild);
    return guild;
  }
}
