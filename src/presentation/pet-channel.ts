import { MessageFlags, type Client, type GuildTextBasedChannel } from 'discord.js';
import type { Guild } from '../domain/guild.ts';
import type { View } from './panels/kit.ts';

/** Posts to the pet channel. Problems are logged, never thrown: a missing channel must not break the game. */
export class PetChannel {
  constructor(private readonly client: Client) {}

  async send(guild: Guild, message: string | View): Promise<string | null> {
    try {
      const body = typeof message === 'string' ? message : { ...message, flags: MessageFlags.IsComponentsV2 } as const;
      return (await this.channelOf(guild)?.send(body))?.id ?? null;
    } catch (error) {
      console.error(`Could not post in guild ${guild.id}`, error);
      return null;
    }
  }

  async edit(guild: Guild, messageId: string, view: View): Promise<void> {
    try {
      await this.channelOf(guild)?.messages.edit(messageId, { ...view, flags: MessageFlags.IsComponentsV2 });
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
