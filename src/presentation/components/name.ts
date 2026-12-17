import { LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, type ModalSubmitInteraction } from 'discord.js';
import type { PetFinder } from '../../application/pet-finder.ts';
import type { AdoptPet } from '../../application/use-cases/adopt-pet.ts';
import type { RenamePet } from '../../application/use-cases/rename-pet.ts';
import type { ComponentHandler, ComponentInteraction, ModalHandler } from '../contracts.ts';
import { messagesIn, type Messages } from '../i18n/index.ts';
import { petName, type PanelKit } from '../panels/kit.ts';
import { petPanel } from '../panels/pet-panel.ts';
import { actorOf, canManage, notFoundText, privateMessages, showPublicly, whisper } from '../replies.ts';

const MAX_LENGTH = 20;

/** Asks for a name in a form, for both adopting and renaming. */
export class NameHandler implements ComponentHandler, ModalHandler {
  readonly prefix = 'name';

  constructor(
    private readonly finder: PetFinder,
    private readonly adopt: AdoptPet,
    private readonly rename: RenamePet,
    private readonly kit: PanelKit,
  ) {}

  /** Checks first, so nobody types a name that will be refused. */
  async execute(interaction: ComponentInteraction, [purpose]: string[]): Promise<void> {
    const t = privateMessages(interaction);
    const found = await this.finder.find(interaction.guildId, { kind: 'mine', userId: interaction.user.id }, Date.now());
    if (found.kind === 'notSetUp' || found.kind === 'wrongMode') return whisper(interaction, notFoundText(t, found));
    if (found.guild.mode === 'shared' && !canManage(interaction)) return whisper(interaction, t.adopt.forbidden);
    if (purpose === 'adopt' && found.kind === 'found') return whisper(interaction, t.adopt.alreadyAdopted(petName(found.pet)));
    if (purpose === 'rename' && found.kind === 'noPet') return whisper(interaction, notFoundText(t, found));
    await interaction.showModal(nameForm(t, purpose === 'rename' ? 'rename' : 'adopt', found.kind === 'found' ? found.pet.name : undefined));
  }

  async submit(interaction: ModalSubmitInteraction<'cached'>, [purpose]: string[]): Promise<void> {
    const name = interaction.fields.getTextInputValue('name');
    await (purpose === 'rename' ? this.submitRename(interaction, name) : this.submitAdoption(interaction, name));
  }

  private async submitAdoption(interaction: ModalSubmitInteraction<'cached'>, name: string): Promise<void> {
    const t = privateMessages(interaction);
    const now = Date.now();
    const result = await this.adopt.execute(interaction.guildId, actorOf(interaction), name, now);
    switch (result.kind) {
      case 'invalidName': return whisper(interaction, t.adopt.invalidName);
      case 'forbidden': return whisper(interaction, t.adopt.forbidden);
      case 'notSetUp': return whisper(interaction, t.missing.notSetUp);
      case 'alreadyAdopted': return whisper(interaction, t.adopt.alreadyAdopted(petName(result.pet)));
      case 'adopted': {
        const { guild, pet } = result;
        return showPublicly(interaction, petPanel(this.kit, guild, pet, now, messagesIn(guild.language).adopt.welcome(petName(pet))));
      }
    }
  }

  private async submitRename(interaction: ModalSubmitInteraction<'cached'>, name: string): Promise<void> {
    const t = privateMessages(interaction);
    const now = Date.now();
    const result = await this.rename.execute(interaction.guildId, actorOf(interaction), name, now);
    switch (result.kind) {
      case 'invalidName': return whisper(interaction, t.adopt.invalidName);
      case 'forbidden': return whisper(interaction, t.adopt.forbidden);
      case 'notSetUp': case 'noPet': case 'wrongMode': return whisper(interaction, notFoundText(t, result));
      case 'renamed': {
        const { guild, pet, oldName } = result;
        const note = messagesIn(guild.language).adopt.renamed(petName({ name: oldName }), petName(pet));
        return showPublicly(interaction, petPanel(this.kit, guild, pet, now, note));
      }
    }
  }
}

export function nameForm(t: Messages, purpose: 'adopt' | 'rename', current?: string): ModalBuilder {
  const input = new TextInputBuilder().setCustomId('name').setStyle(TextInputStyle.Short).setMaxLength(MAX_LENGTH).setRequired(true);
  if (current) input.setValue(current);
  return new ModalBuilder().setCustomId(`name:${purpose}`).setTitle(t.buttons[purpose])
    .addLabelComponents(new LabelBuilder().setLabel(t.adopt.nameLabel).setDescription(t.adopt.nameHint).setTextInputComponent(input));
}
