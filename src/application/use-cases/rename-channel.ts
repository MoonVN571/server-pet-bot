import type { Guild } from '../../domain/guild.ts';
import type { KeyedMutex } from '../keyed-mutex.ts';
import type { PetFinder } from '../pet-finder.ts';
import type { ChannelNamer, GuildRepository } from '../ports.ts';

/** Keeps the channel name in step with the pet's mood, within Discord's rename limits. */
export class RenameChannel {
  constructor(
    private readonly guilds: GuildRepository,
    private readonly finder: PetFinder,
    private readonly mutex: KeyedMutex,
    private readonly nameFor: ChannelNamer,
  ) {}

  /** Returns the name to request now, or null. The wait restarts here, so failures are not retried in a tight loop. */
  begin(guildId: string, now: number): Promise<string | null> {
    return this.mutex.run(guildId, async () => {
      const guild = await this.guilds.find(guildId);
      const name = guild && (await this.desiredName(guild, now));
      if (!name || !guild.needsRename(name, now)) return null;
      guild.renameRequested(now);
      await this.guilds.save(guild);
      return name;
    });
  }

  confirm(guildId: string, channelName: string): Promise<void> {
    return this.mutex.run(guildId, async () => {
      const guild = await this.guilds.find(guildId);
      if (!guild) return;
      guild.renamed(channelName);
      await this.guilds.save(guild);
    });
  }

  private async desiredName(guild: Guild, now: number): Promise<string | null> {
    if (guild.mode === 'personal') return this.nameFor(guild, null);
    const found = await this.finder.find(guild.id, { kind: 'shared' }, now);
    return found.kind === 'found' ? this.nameFor(guild, found.pet) : null;
  }
}
