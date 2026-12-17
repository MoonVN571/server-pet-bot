import type { PlayEvent } from '../../application/use-cases/play-event.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { messagesIn } from '../i18n/index.ts';
import { eventPanel, eventReward } from '../panels/event-panel.ts';
import { petName, type PanelKit } from '../panels/kit.ts';
import { evolutionText } from '../panels/pet-panel.ts';
import type { PetChannel } from '../pet-channel.ts';
import { notFoundText, privateMessages, redraw, whisper } from '../replies.ts';

export class EventHandler implements ComponentHandler {
  readonly prefix = 'event';

  constructor(private readonly play: PlayEvent, private readonly kit: PanelKit, private readonly channel: PetChannel) {}

  async execute(interaction: ComponentInteraction, [startedAt]: string[]): Promise<void> {
    await interaction.deferUpdate();
    const t = privateMessages(interaction);
    const result = await this.play.join(interaction.guildId, interaction.user.id, Number(startedAt), Date.now());
    switch (result.kind) {
      case 'closed': case 'alreadyJoined': return whisper(interaction, t.event[result.kind]);
      case 'ranAway': return whisper(interaction, t.care.ranAway);
      case 'notSetUp': case 'noPet': case 'wrongMode': return whisper(interaction, notFoundText(t, result));
    }

    const { guild, event, pet, coins, drop, evolvedTo } = result;
    const shared = messagesIn(guild.language);
    const reward = eventReward(this.kit, event);
    const outcome = result.kind === 'completed'
      ? `${shared.event.won(petName(pet), reward)} ${shared.event.helperReward(`+${this.kit.coins(coins)}`)}`
      : undefined;
    await redraw(interaction, eventPanel(this.kit, guild, event, outcome));

    if (event.goal === null) await whisper(interaction, t.event.joined(petName(pet), `${reward} +${this.kit.coins(coins)}`));
    if (drop) await this.channel.send(guild, `${this.kit.icon(drop)} ${shared.wardrobe.found(petName(pet), shared.wardrobe.items[drop])}`);
    if (evolvedTo) await this.channel.send(guild, evolutionText(this.kit, guild, pet));
  }
}
