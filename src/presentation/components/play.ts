import type { PlayTogether } from '../../application/use-cases/play-together.ts';
import { isToy } from '../../domain/bond.ts';
import type { Context } from '../context.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { relative, type PanelKit } from '../panels/kit.ts';
import { playPanel } from '../panels/play-panel.ts';
import { redraw } from '../redraw.ts';

/** `play:open:<couple>` posts a game for both; `play:pick:<couple>:<toy>` is one person's guess. */
export class PlayHandler implements ComponentHandler {
  readonly prefix = 'play';

  constructor(private readonly play: PlayTogether, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, coupleId = '', toy]: string[], context: Context): Promise<void> {
    const { t, actor } = context;
    const now = Date.now();
    if (action === 'open') {
      await interaction.deferUpdate();
      const result = await this.play.start(coupleId, actor, now);
      if (result.kind === 'tooSoon') return context.whisper(t.play.tooSoon(relative(result.readyAt)));
      if (result.kind === 'refused') return context.whisper(t.play.refused);
      if (result.kind !== 'started' && result.kind !== 'resumed') return context.whisper(t.unavailable[result.kind]);
      // A game under way is shown again, in case its message is far up, but the partner was already called.
      const ping = result.kind === 'started' ? [result.home.couple.partnerOf(actor.userId)] : [];
      return context.show(playPanel(this.kit, await context.publicMessages(), result.home, now), ping);
    }
    if (action !== 'pick' || !isToy(toy)) return;
    await interaction.deferUpdate();
    const result = await this.play.pick(coupleId, actor, toy, now);
    switch (result.kind) {
      case 'refused': return context.whisper(t.play.refused);
      case 'gone': return context.whisper(t.play.gone);
      case 'picked': return context.whisper(t.play.picked2);
      case 'notYours': return context.whisper(t.unavailable.notYours);
      case 'waiting': return redraw(interaction, playPanel(this.kit, await context.publicMessages(), result.home, now));
      case 'finished': return redraw(interaction, playPanel(this.kit, await context.publicMessages(), result.home, now, result));
      default: return context.whisper(t.unavailable[result.kind]);
    }
  }
}
