import type { Client, GuildTextBasedChannel, MessageCreateOptions, MessageEditOptions } from 'discord.js';
import type { Guild } from '../domain/guild.ts';

/** Posts to the pet channel. Problems are logged, never thrown: a missing channel must not break the game. */
export class PetChannel {
  constructor(private readonly client: Client) {}

  async send(guild: Guild, message: string | MessageCreateOptions): Promise<string | null> {
    try {
      return (await this.channelOf(guild)?.send(message))?.id ?? null;
    } catch (error) {
      console.error(`Could not post in guild ${guild.id}`, error);
      return null;
    }
  }

  async edit(guild: Guild, messageId: string, message: MessageEditOptions): Promise<void> {
    try {
      await this.channelOf(guild)?.messages.edit(messageId, message);
    } catch (error) {
      console.error(`Could not edit a message in guild ${guild.id}`, error);
    }
  }

  async rename(guild: Guild, name: string): Promise<boolean> {
    const channel = this.channelOf(guild);
    if (!channel || channel.isThread()) return false;
    try {
      await channel.setName(name, 'Pet mood changed');
      return true;
    } catch (error) {
      console.error(`Could not rename the channel in guild ${guild.id}`, error);
      return false;
    }
  }

  exists(guild: Guild): boolean {
    return this.channelOf(guild) !== null;
  }

  private channelOf(guild: Guild): GuildTextBasedChannel | null {
    const channel = this.client.guilds.cache.get(guild.id)?.channels.cache.get(guild.channelId);
    return channel?.isTextBased() ? channel : null;
  }
}
