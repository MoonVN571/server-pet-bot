import type {
  ButtonInteraction, ChatInputCommandInteraction, RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord.js';

/** A slash command. A new command is a new class plus one line in main.ts; nothing else changes. */
export interface Command {
  readonly definition: RESTPostAPIChatInputApplicationCommandsJSONBody;
  execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void>;
}

/** Handles buttons whose custom id starts with `prefix:`; `args` holds the remaining parts. */
export interface ButtonHandler {
  readonly prefix: string;
  execute(interaction: ButtonInteraction<'cached'>, args: string[]): Promise<void>;
}
