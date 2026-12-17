import { Events, type Client, type Interaction } from 'discord.js';
import type { ChatListener } from './chat-listener.ts';
import type { ButtonHandler, Command } from './contracts.ts';
import type { EmojiBook } from './emoji-book.ts';
import { privateMessages, whisper } from './replies.ts';
import type { Scheduler } from './scheduler.ts';

/** Custom ids used by cards posted before v2. */
const V1_BUTTONS: Record<string, string> = { 'pet:feed': 'care:feed', 'pet:stroke': 'care:stroke', 'pet:coax': 'coax' };

/** Connects Discord events to their handlers. It knows no command in particular. */
export class Bot {
  private readonly commands: Map<string, Command>;
  private readonly buttons: Map<string, ButtonHandler>;

  constructor(
    private readonly client: Client,
    commands: readonly Command[],
    buttons: readonly ButtonHandler[],
    private readonly emojis: EmojiBook,
    private readonly chat: ChatListener,
    private readonly scheduler: Scheduler,
  ) {
    this.commands = new Map(commands.map((command) => [command.definition.name, command]));
    this.buttons = new Map(buttons.map((button) => [button.prefix, button]));
  }

  async start(token: string): Promise<void> {
    this.client.once(Events.ClientReady, async ({ user, application }) => {
      console.log(`Logged in as ${user.tag}`);
      await application.commands.set([...this.commands.values()].map((command) => command.definition))
        .catch((error) => console.error('Could not register slash commands', error));
      this.scheduler.start();
      await this.emojis.sync(application)
        .catch((error) => console.error('Could not upload the custom emojis, using standard ones', error));
    });
    this.client.on(Events.Error, (error) => console.error('Discord client error', error));
    this.client.on(Events.MessageCreate, (message) => {
      this.chat.onMessage(message).catch((error) => console.error('Could not count a chat message', error));
    });
    this.client.on(Events.InteractionCreate, (interaction) => void this.onInteraction(interaction));
    await this.client.login(token);
  }

  async stop(): Promise<void> {
    this.scheduler.stop();
    await this.client.destroy();
  }

  private async onInteraction(interaction: Interaction): Promise<void> {
    if (!interaction.inCachedGuild()) return;
    if (!interaction.isChatInputCommand() && !interaction.isButton()) return;
    try {
      if (interaction.isButton()) {
        const [prefix = '', ...args] = (V1_BUTTONS[interaction.customId] ?? interaction.customId).split(':');
        await this.buttons.get(prefix)?.execute(interaction, args);
      } else {
        await this.commands.get(interaction.commandName)?.execute(interaction);
      }
    } catch (error) {
      console.error('Interaction failed', error);
      await whisper(interaction, privateMessages(interaction).error).catch(() => {});
    }
  }
}
