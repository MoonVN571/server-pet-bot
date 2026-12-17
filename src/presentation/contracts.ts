import type {
  AnySelectMenuInteraction, ButtonInteraction, ChatInputCommandInteraction, ModalSubmitInteraction, RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord.js';

/** A slash command. A new command is a new class plus one line in main.ts; nothing else changes. */
export interface Command {
  readonly definition: RESTPostAPIChatInputApplicationCommandsJSONBody;
  execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<void>;
}

export type ComponentInteraction = ButtonInteraction<'cached'> | AnySelectMenuInteraction<'cached'>;

/** Handles buttons and menus whose custom id starts with `prefix:`; `args` holds the remaining parts. */
export interface ComponentHandler {
  readonly prefix: string;
  execute(interaction: ComponentInteraction, args: string[]): Promise<void>;
}

/** Handles submitted forms, matched the same way. */
export interface ModalHandler {
  readonly prefix: string;
  submit(interaction: ModalSubmitInteraction<'cached'>, args: string[]): Promise<void>;
}
