import { MessageFlags, PermissionFlagsBits, type RepliableInteraction } from 'discord.js';
import type { NotFound, Target } from '../application/pet-finder.ts';
import type { Actor } from '../application/use-cases/adopt-pet.ts';
import type { ComponentInteraction } from './contracts.ts';
import { languageOf, messagesIn, type Messages } from './i18n/index.ts';
import type { View } from './panels/kit.ts';

type Cached = RepliableInteraction<'cached'>;

/** Messages in the member's own language, for replies only they can see. */
export const privateMessages = (interaction: Cached): Messages => messagesIn(languageOf(interaction.locale));

export const canManage = (interaction: Cached) => interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild);
export const actorOf = (interaction: Cached): Actor => ({ userId: interaction.user.id, canManage: canManage(interaction) });

/** Sends text that only the member can see, whatever state the interaction is in. */
export async function whisper(interaction: Cached, content: string): Promise<void> {
  const reply = { content, flags: MessageFlags.Ephemeral } as const;
  await (interaction.deferred || interaction.replied ? interaction.followUp(reply) : interaction.reply(reply));
}

export async function showPublicly(interaction: Cached, view: View): Promise<void> {
  await interaction.reply({ ...view, flags: MessageFlags.IsComponentsV2 });
}

export async function showPrivately(interaction: Cached, view: View): Promise<void> {
  await interaction.reply({ ...view, flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral] });
}

/** Replaces the message a component belongs to. Cards from before v3 used embeds, which have to be cleared. */
export async function redraw(interaction: ComponentInteraction, view: View): Promise<void> {
  const old = interaction.message.flags.has(MessageFlags.IsComponentsV2) ? {} : { content: null, embeds: [] };
  const message = { ...old, ...view, attachments: [], flags: MessageFlags.IsComponentsV2 } as const;
  await (interaction.deferred || interaction.replied ? interaction.editReply(message) : interaction.update(message));
}

export function notFoundText(t: Messages, result: NotFound, aboutSomeoneElse = false): string {
  if (result.kind !== 'noPet') return t.missing[result.kind];
  if (result.guild.mode === 'shared') return t.missing.noSharedPet;
  return aboutSomeoneElse ? t.missing.noOtherPet : t.missing.noOwnPet;
}

/** Reads the pet a button belongs to: an owner id, or "shared". */
export const targetFrom = (value: string | undefined): Target =>
  !value || value === 'shared' ? { kind: 'shared' } : { kind: 'owned', ownerId: value };
