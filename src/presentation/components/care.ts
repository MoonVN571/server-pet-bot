import type { CareForPet } from '../../application/use-cases/care-for-pet.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import { relative, type PanelKit } from '../panels/kit.ts';
import { evolutionText, petPanel } from '../panels/pet-panel.ts';
import type { PetChannel } from '../pet-channel.ts';
import { notFoundText, privateMessages, redraw, targetFrom, whisper } from '../replies.ts';

export class CareHandler implements ComponentHandler {
  readonly prefix = 'care';

  constructor(private readonly care: CareForPet, private readonly kit: PanelKit, private readonly channel: PetChannel) {}

  async execute(interaction: ComponentInteraction, [action, target]: string[]): Promise<void> {
    if (action !== 'feed' && action !== 'stroke') return;
    await interaction.deferUpdate();
    const now = Date.now();
    const t = privateMessages(interaction);
    const result = await this.care.execute(interaction.guildId, interaction.user.id, targetFrom(target), action, now);
    if (result.kind === 'notSetUp' || result.kind === 'noPet' || result.kind === 'wrongMode') {
      return whisper(interaction, notFoundText(t, result, true));
    }

    const { guild, pet } = result;
    const text = messagesIn(guild.language).care;
    const note = result.kind === 'done'
      ? text[action === 'feed' ? 'fed' : 'stroked'](String(interaction.user), `+${this.kit.coins(result.coins)}`)
      : undefined;
    // Redrawn even when refused, so an old card catches up with the pet.
    await redraw(interaction, petPanel(this.kit, guild, pet, now, note));

    if (result.kind === 'refused') await whisper(interaction, t.care[result.reason]);
    if (result.kind === 'cooldown') await whisper(interaction, t.care.cooldown(relative(result.readyAt)));
    if (result.kind === 'done' && result.evolvedTo) await this.channel.send(guild, evolutionText(this.kit, guild, pet));
  }
}
