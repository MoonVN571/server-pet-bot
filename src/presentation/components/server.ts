import type { ModalSubmitInteraction } from 'discord.js';
import type { ConfigureGuild } from '../../application/use-cases/configure-guild.ts';
import type { PlayEvent } from '../../application/use-cases/play-event.ts';
import type { GuildSettings } from '../../domain/guild.ts';
import { parsePrefix } from '../../domain/prefix.ts';
import { isSpecies } from '../../domain/species.ts';
import type { Context } from '../context.ts';
import type { ComponentHandler, ComponentInteraction, ModalHandler } from '../contracts.ts';
import { adoptForm, prefixForm } from '../forms.ts';
import type { Pages } from '../pages.ts';
import { notePanel } from '../panels/couple-panels.ts';
import { eventPanel, eventReward } from '../panels/event-panel.ts';
import { petName, type PanelKit } from '../panels/kit.ts';
import { evolutionText, petPanel } from '../panels/pet-panel.ts';
import { redraw } from '../redraw.ts';
import { decodeRef } from '../refs.ts';
import type { ServerSettings } from '../server-settings.ts';

export class SettingsHandler implements ComponentHandler, ModalHandler {
  readonly prefix = 'setup';

  constructor(
    private readonly configure: ConfigureGuild,
    private readonly settings: ServerSettings,
    private readonly pages: Pages,
    private readonly kit: PanelKit,
  ) {}

  async execute(interaction: ComponentInteraction, [field, value]: string[], context: Context): Promise<void> {
    const { t, server } = context;
    if (!context.canManage) return context.whisper(t.setup.forbidden);
    if (field === 'adopt') return interaction.showModal(adoptForm(this.kit, t));
    await interaction.deferUpdate();

    const changes = changesFrom(field, interaction.isAnySelectMenu() ? interaction.values[0] : value);
    if (!changes) return;
    this.settings.remember(await this.configure.execute(server.id, changes));
    await this.refresh(interaction, context);
  }

  /** The form that adopts the server pet. */
  async submit(interaction: ModalSubmitInteraction<'cached'>, _args: string[], context: Context): Promise<void> {
    const { t } = context;
    await interaction.deferUpdate();
    const species = interaction.fields.getStringSelectValues('species')[0];
    if (!isSpecies(species)) return;
    const now = Date.now();
    const result = await this.configure.adoptServerPet(context.actor, interaction.fields.getTextInputValue('name'), species, now);
    if (result.kind !== 'adopted') {
      return context.whisper({ invalidName: t.name.invalid, forbidden: t.name.forbidden, alreadyAdopted: t.setup.alreadyAdopted }[result.kind]);
    }
    const all = await context.publicMessages();
    const { pet, guild } = result;
    await this.refresh(interaction, context);
    await context.show(petPanel(this.kit, all, { pet, ref: 'server', coaxersNeeded: guild.coaxersNeeded }, now, all.setup.welcome(petName(pet))));
  }

  private async refresh(interaction: ComponentInteraction | ModalSubmitInteraction<'cached'>, context: Context): Promise<void> {
    const view = await this.pages.render('setup', 'server', context, Date.now());
    if (typeof view !== 'string') await redraw(interaction, view);
  }
}

function changesFrom(field: string | undefined, value: string | undefined): Partial<GuildSettings> | null {
  if (!value) return null;
  if (field === 'language' && (value === 'en' || value === 'vi')) return { language: value };
  if (field === 'moments') return { momentsEnabled: value === 'on' };
  const coaxersNeeded = Number(value);
  return field === 'coaxers' && coaxersNeeded >= 1 && coaxersNeeded <= 5 ? { coaxersNeeded } : null;
}

/** Changes the prefix, from a form or from `@Bot prefix !`. */
export class PrefixHandler implements ComponentHandler, ModalHandler {
  readonly prefix = 'prefix';

  constructor(private readonly configure: ConfigureGuild, private readonly settings: ServerSettings) {}

  async execute(interaction: ComponentInteraction, _args: string[], context: Context): Promise<void> {
    if (!context.canManage) return context.whisper(context.t.setup.forbidden);
    await interaction.showModal(prefixForm(context.t, await context.prefix()));
  }

  submit(interaction: ModalSubmitInteraction<'cached'>, _args: string[], context: Context): Promise<void> {
    return this.change(context, interaction.fields.getTextInputValue('prefix'));
  }

  async change(context: Context, input: string): Promise<void> {
    if (!context.canManage) return context.whisper(context.t.setup.forbidden);
    const prefix = parsePrefix(input);
    if (!prefix) return context.whisper(context.t.setup.prefixInvalid);
    this.settings.remember(await this.configure.execute(context.server.id, { prefix }));
    await context.say((await context.publicMessages()).setup.prefixChanged(prefix));
  }
}

export class EventHandler implements ComponentHandler {
  readonly prefix = 'event';

  constructor(private readonly play: PlayEvent, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [value, startedAt]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    const { t } = context;
    const all = await context.publicMessages();
    const ref = decodeRef(value);
    const result = await this.play.join(ref, context.actor, Number(startedAt), Date.now());
    switch (result.kind) {
      // Nobody watches the clock, so the first late click is what closes the message.
      case 'closed': return redraw(interaction, notePanel(this.kit, all.event.lost));
      case 'alreadyJoined': case 'ranAway': return context.whisper(t.event[result.kind]);
      case 'joined': return redraw(interaction, eventPanel(this.kit, all, ref, result.home.pet.name, result.event));
      case 'completed': {
        const { home: { pet }, event, coins, drop, evolvedTo } = result;
        const outcome = `${all.event.won(petName(pet), eventReward(this.kit, event))} ${all.event.helperReward(`+${this.kit.coins(coins)}`)}`;
        await redraw(interaction, eventPanel(this.kit, all, ref, pet.name, event, outcome));
        if (drop) await context.say(`${this.kit.icon(drop)} ${all.wardrobe.found(petName(pet), all.wardrobe.items[drop])}`);
        if (evolvedTo) await context.say(evolutionText(this.kit, all, pet));
        return;
      }
      default: return context.whisper(t.unavailable[result.kind]);
    }
  }
}
