import type { HomeRef } from '../application/households.ts';
import type { Random } from '../application/ports.ts';
import type { Happen, Moment } from '../application/use-cases/happen.ts';
import type { Context } from './context.ts';
import { eventPanel } from './panels/event-panel.ts';
import { petName, type PanelKit } from './panels/kit.ts';

/** Tells what is new with a pet, in the channel where someone just used it. */
export class News {
  constructor(private readonly happen: Happen, private readonly kit: PanelKit, private readonly random: Random) {}

  /** Usually there is nothing to tell. */
  async tell(context: Context, ref: HomeRef): Promise<void> {
    const moment = await this.happen.ifDue(ref, context.actor, Date.now());
    if (moment) await this.post(context, moment);
  }

  async force(context: Context, ref: HomeRef): Promise<void> {
    const moment = await this.happen.force(ref, context.actor, Date.now());
    await ('home' in moment ? this.post(context, moment) : context.whisper(context.t.unavailable[moment.kind]));
  }

  private async post(context: Context, moment: Moment): Promise<void> {
    const t = await context.publicMessages();
    const { pet, ref } = moment.home;
    if (moment.kind === 'event') return context.show(eventPanel(this.kit, t, ref, pet.name, moment.event));
    const lines = t.talk[pet.state];
    await context.say(lines[Math.floor(this.random() * lines.length)]!(petName(pet)));
  }
}
