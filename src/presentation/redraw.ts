import { MessageFlags, type ModalSubmitInteraction } from 'discord.js';
import type { ComponentInteraction } from './contracts.ts';
import type { View } from './panels/kit.ts';

/** Replaces the message a button, menu or form belongs to. The interaction must be deferred with `deferUpdate`. */
export async function redraw(interaction: ComponentInteraction | ModalSubmitInteraction<'cached'>, view: View): Promise<void> {
  await interaction.editReply({ ...view, attachments: [], flags: MessageFlags.IsComponentsV2 });
}
