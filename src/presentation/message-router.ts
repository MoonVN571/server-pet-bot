import type { Message } from 'discord.js';
import { isRelation } from '../domain/invite.ts';
import { MessageContext } from './context.ts';
import type { Command } from './contracts.ts';
import type { PanelKit } from './panels/kit.ts';
import type { ServerSettings } from './server-settings.ts';

/** Finds commands in messages, after the server's prefix or a mention of the bot. */
export class MessageRouter {
  private readonly commands: Map<string, Command>;

  constructor(commands: readonly Command[], private readonly settings: ServerSettings, private readonly kit: PanelKit) {
    this.commands = new Map(commands.flatMap((command) => command.names.map((name) => [name, command] as const)));
  }

  async onMessage(message: Message): Promise<void> {
    if (!message.inGuild() || message.author.bot || message.webhookId || message.system || !message.content) return;
    const prefix = await this.settings.prefixOf(message.guildId);
    const words = commandWords(message.content, prefix, message.client.user.id);
    if (!words) return;
    // A bare mention asks for help. Unknown words are ignored: plenty of sentences start with a dot.
    const [name = 'help', ...rest] = words;
    const command = this.commands.get(name.toLowerCase());
    if (!command) return;

    const own = await this.settings.messagesOf(message.guildId, message.guild.preferredLocale);
    const mentioned = rest.map((word) => /^<@!?(\d+)>$/.exec(word)?.[1]).find(Boolean);
    const member = mentioned ? message.mentions.users.get(mentioned) : undefined;
    const context = new MessageContext(message, own, this.kit, this.settings);
    try {
      await command.run(context, { member, relation: rest.find(isRelation), words: rest });
    } catch (error) {
      console.error(`Command ${name} failed`, error);
      await context.whisper(own.error).catch(() => {});
    }
  }
}

/** The words after a prefix or a leading mention; null when the message is not for the bot. */
export function commandWords(content: string, prefix: string, botId: string): string[] | null {
  const mention = new RegExp(`^<@!?${botId}>`).exec(content)?.[0];
  if (mention) return content.slice(mention.length).trim().split(/\s+/).filter(Boolean);
  if (!content.toLowerCase().startsWith(prefix.toLowerCase())) return null;
  const rest = content.slice(prefix.length);
  // ". pet" is a sentence, ".pet" is a command.
  return /^\S/.test(rest) ? rest.trim().split(/\s+/) : null;
}
