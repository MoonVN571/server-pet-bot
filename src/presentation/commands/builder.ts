import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

interface Text {
  en: string;
  vi: string;
}

/** English is the default everywhere; Discord shows Vietnamese to members whose client uses it. */
export const command = (name: Text, description: Text) =>
  localize(new SlashCommandBuilder(), name, description).setContexts(InteractionContextType.Guild);

interface Localizable {
  setName(name: string): this;
  setDescription(description: string): this;
  setNameLocalizations(names: { vi: string }): this;
  setDescriptionLocalizations(descriptions: { vi: string }): this;
}

export const localize = <T extends Localizable>(target: T, name: Text, description: Text): T =>
  target.setName(name.en).setNameLocalizations({ vi: name.vi })
    .setDescription(description.en).setDescriptionLocalizations({ vi: description.vi });
