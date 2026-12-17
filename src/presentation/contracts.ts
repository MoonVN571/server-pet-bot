import type { AnySelectMenuInteraction, ButtonInteraction, ModalSubmitInteraction, User } from 'discord.js';
import type { Relation } from '../domain/invite.ts';
import type { Context } from './context.ts';

/** What someone typed after a command, whether it came from a slash command or a message. */
export interface CommandInput {
  member?: User | undefined;
  relation?: Relation | undefined;
  /** Remaining words of a message; always empty for slash commands. */
  words: string[];
}

/** One command, independent of how it was called. A new command is a new object in the list of main.ts. */
export interface Command {
  /** The slash path, such as "couple invite", or null when it only works with a prefix. */
  readonly slash: string | null;
  /** Names that work after the prefix or a mention. */
  readonly names: readonly string[];
  run(context: Context, input: CommandInput): Promise<void>;
}

export type ComponentInteraction = ButtonInteraction<'cached'> | AnySelectMenuInteraction<'cached'>;

/** Handles buttons and menus whose custom id starts with `prefix:`; `args` holds the remaining parts. */
export interface ComponentHandler {
  readonly prefix: string;
  execute(interaction: ComponentInteraction, args: string[], context: Context): Promise<void>;
}

/** Handles submitted forms, matched the same way. */
export interface ModalHandler {
  readonly prefix: string;
  submit(interaction: ModalSubmitInteraction<'cached'>, args: string[], context: Context): Promise<void>;
}
