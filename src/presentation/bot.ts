import { Events, type Client, type Interaction } from 'discord.js';
import { isRelation } from '../domain/invite.ts';
import type { ChatListener } from './chat-listener.ts';
import { SLASH_COMMANDS } from './commands/slash.ts';
import { InFlight } from './in-flight.ts';
import { InteractionContext } from './context.ts';
import type { Command, ComponentHandler, ModalHandler } from './contracts.ts';
import type { EmojiBook } from './emoji-book.ts';
import type { MessageRouter } from './message-router.ts';
import type { Pages } from './pages.ts';
import type { ServerSettings } from './server-settings.ts';

/** Railway allows some seconds between SIGTERM and SIGKILL. */
const STOP_LIMIT = 5000;

/** Connects Discord events to their handlers. It knows no command in particular. */
export class Bot {
  private readonly commands: Map<string | null, Command>;
  private readonly components: Map<string, ComponentHandler>;
  private readonly modals: Map<string, ModalHandler>;
  private readonly inFlight = new InFlight();
  private stopping = false;

  constructor(
    private readonly client: Client,
    private readonly parts: {
      commands: readonly Command[]; components: readonly ComponentHandler[]; modals: readonly ModalHandler[];
      emojis: EmojiBook; chat: ChatListener; router: MessageRouter; pages: Pages; settings: ServerSettings;
    },
  ) {
    const { commands, components, modals } = parts;
    this.commands = new Map(commands.map((command) => [command.slash, command]));
    this.components = new Map(components.map((handler) => [handler.prefix, handler]));
    this.modals = new Map(modals.map((handler) => [handler.prefix, handler]));
  }

  async start(token: string): Promise<void> {
    const { emojis, chat, router } = this.parts;
    this.client.once(Events.ClientReady, async ({ user, application }) => {
      console.log(`Logged in as ${user.tag}`);
      await application.commands.set(SLASH_COMMANDS).catch((error) => console.error('Could not register slash commands', error));
      await emojis.sync(application)
        .then(() => console.log('Custom emojis are ready'))
        .catch((error) => console.error('Could not upload the custom emojis, using standard ones', error));
    });
    this.client.on(Events.Error, (error) => console.error('Discord client error', error));
    this.client.on(Events.MessageCreate, (message) => {
      if (this.stopping) return;
      this.inFlight.track(chat.onMessage(message).catch((error) => console.error('Could not count a chat message', error)));
      this.inFlight.track(router.onMessage(message).catch((error) => console.error('Could not read a command', error)));
    });
    this.client.on(Events.InteractionCreate, (interaction) => {
      if (!this.stopping) this.inFlight.track(this.onInteraction(interaction));
    });
    await this.client.login(token);
  }

  /** Takes no new work, and lets what has started save and answer first. */
  async stop(): Promise<void> {
    this.stopping = true;
    await this.inFlight.settle(STOP_LIMIT);
    await this.client.destroy();
  }

  private async onInteraction(interaction: Interaction): Promise<void> {
    if (!interaction.inCachedGuild()) return;
    if (!interaction.isChatInputCommand() && !interaction.isMessageComponent() && !interaction.isModalSubmit()) return;
    const context = new InteractionContext(interaction, this.parts.pages, this.parts.settings);
    try {
      if (interaction.isChatInputCommand()) {
        const { options } = interaction;
        const path = [interaction.commandName, options.getSubcommand(false)].filter(Boolean).join(' ');
        const relation = options.getString('relation') ?? undefined;
        await this.commands.get(path)?.run(context, {
          member: options.getUser('member') ?? undefined, relation: isRelation(relation) ? relation : undefined, words: [],
        });
        return;
      }
      const [prefix = '', ...args] = interaction.customId.split(':');
      if (interaction.isModalSubmit()) await this.modals.get(prefix)?.submit(interaction, args, context);
      else await this.components.get(prefix)?.execute(interaction, args, context);
    } catch (error) {
      console.error('Interaction failed', error);
      await context.whisper(context.t.error).catch(() => {});
    }
  }
}
