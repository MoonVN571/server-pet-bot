import { MessageFlags, type BaseInteraction, type RepliableInteraction } from 'discord.js';
import type { NotFound, Target } from '../application/pet-finder.ts';
import { languageOf, messagesIn, type Messages } from './i18n/index.ts';

/** Messages in the member's own language, for replies only they can see. */
export const privateMessages = (interaction: BaseInteraction): Messages => messagesIn(languageOf(interaction.locale));

/** Sends text that only the member can see, whatever state the interaction is in. */
export async function whisper(interaction: RepliableInteraction, content: string): Promise<void> {
  const reply = { content, flags: MessageFlags.Ephemeral } as const;
  await (interaction.deferred || interaction.replied ? interaction.followUp(reply) : interaction.reply(reply));
}

export function notFoundText(t: Messages, result: NotFound, aboutSomeoneElse = false): string {
  if (result.kind !== 'noPet') return t.missing[result.kind];
  if (result.guild.mode === 'shared') return t.missing.noSharedPet;
  return aboutSomeoneElse ? t.missing.noOtherPet : t.missing.noOwnPet;
}

/** Reads the pet a button belongs to: an owner id, or "shared". */
export const targetFrom = (value: string | undefined): Target =>
  !value || value === 'shared' ? { kind: 'shared' } : { kind: 'owned', ownerId: value };
