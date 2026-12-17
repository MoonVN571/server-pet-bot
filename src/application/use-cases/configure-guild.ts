import { DEFAULT_COAXERS, Guild, type GuildSettings, type Language } from '../../domain/guild.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { GuildRepository } from '../ports.ts';

export class ConfigureGuild {
  constructor(private readonly guilds: GuildRepository, private readonly mutex: KeyedMutex) {}

  /** Returns null when the first setup has no channel. `defaultLanguage` only applies to the first setup. */
  execute(guildId: string, changes: Partial<GuildSettings>, defaultLanguage: Language, now: number): Promise<Guild | null> {
    return this.mutex.run(guildId, async () => {
      let guild = await this.guilds.find(guildId);
      if (guild) {
        guild.configure(changes, now);
      } else {
        if (!changes.channelId) return null;
        guild = Guild.create(guildId, {
          channelId: changes.channelId,
          mode: changes.mode ?? 'shared',
          language: changes.language ?? defaultLanguage,
          coaxersNeeded: changes.coaxersNeeded ?? DEFAULT_COAXERS,
          momentsEnabled: changes.momentsEnabled ?? true,
        }, now);
      }
      await this.guilds.save(guild);
      return guild;
    });
  }
}
