import type { ButtonInteraction } from 'discord.js';
import type { PlayEvent } from '../../application/use-cases/play-event.ts';
import type { ButtonHandler } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import type { PetChannel } from '../pet-channel.ts';
import { notFoundText, privateMessages, whisper } from '../replies.ts';
import { petName, type Views } from '../views.ts';

export class EventButton implements ButtonHandler {
  readonly prefix = 'event';

  constructor(private readonly play: PlayEvent, private readonly views: Views, private readonly channel: PetChannel) {}

  async execute(interaction: ButtonInteraction<'cached'>, [startedAt]: string[]): Promise<void> {
    await interaction.deferUpdate();
    const t = privateMessages(interaction);
    const result = await this.play.join(interaction.guildId, interaction.user.id, Number(startedAt), Date.now());
    switch (result.kind) {
      case 'closed': case 'alreadyJoined': return whisper(interaction, t.event[result.kind]);
      case 'ranAway': return whisper(interaction, t.care.ranAway);
      case 'notSetUp': case 'noPet': case 'wrongMode': return whisper(interaction, notFoundText(t, result));
    }

    const { guild, event, pet, evolvedTo } = result;
    const reward = this.views.reward(event);
    const outcome = result.kind === 'completed' ? messagesIn(guild.language).event.won(petName(pet), reward) : undefined;
    // The original story stays: in personal mode it names a pet other than the helper's.
    const story = interaction.message.embeds[0]?.description?.split('\n\n')[0];
    const view = this.views.event(guild, event, null, outcome);
    const [embed] = view.embeds;
    if (story && embed) embed.setDescription([story, embed.data.description].filter(Boolean).join('\n\n'));
    await interaction.editReply(view);

    if (event.goal === null) await whisper(interaction, t.event.joined(petName(pet), reward));
    if (evolvedTo) await this.channel.send(guild, this.views.evolution(guild, pet));
  }
}
