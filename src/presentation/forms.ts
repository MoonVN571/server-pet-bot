import { LabelBuilder, ModalBuilder, StringSelectMenuBuilder, TextInputBuilder, TextInputStyle } from 'discord.js';
import { SPECIES } from '../domain/species.ts';
import type { Messages } from './i18n/index.ts';
import type { PanelKit } from './panels/kit.ts';

const NAME_LENGTH = 20;
const PREFIX_LENGTH = 5;

const textField = (id: string, label: string, hint: string, maxLength: number, value?: string) => {
  const input = new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setMaxLength(maxLength).setRequired(true);
  if (value) input.setValue(value);
  return new LabelBuilder().setLabel(label).setDescription(hint).setTextInputComponent(input);
};

export const nameForm = (id: string, title: string, t: Messages, current?: string) =>
  new ModalBuilder().setCustomId(id).setTitle(title).addLabelComponents(textField('name', t.name.label, t.name.hint, NAME_LENGTH, current));

export const prefixForm = (t: Messages, current: string) =>
  new ModalBuilder().setCustomId('prefix:set').setTitle(t.setup.changePrefix)
    .addLabelComponents(textField('prefix', t.setup.changePrefix, t.setup.prefixRules, PREFIX_LENGTH, current));

export const adoptForm = (kit: PanelKit, t: Messages) =>
  new ModalBuilder().setCustomId('setup:adopt').setTitle(t.buttons.adoptServer).addLabelComponents(
    new LabelBuilder().setLabel(t.name.species).setStringSelectMenuComponent(
      new StringSelectMenuBuilder().setCustomId('species').addOptions(SPECIES.map((species) => ({ value: species, label: t.species[species], emoji: kit.icon(species) })))),
    textField('name', t.name.label, t.name.hint, NAME_LENGTH),
  );
