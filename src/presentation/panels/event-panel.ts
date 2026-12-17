import { ButtonStyle, userMention } from 'discord.js';
import type { HomeRef } from '../../application/households.ts';
import type { Effect } from '../../domain/pet.ts';
import { EVENT_DURATION, PET_EVENTS, type ActiveEvent } from '../../domain/pet-event.ts';
import type { Messages } from '../i18n/index.ts';
import { encodeRef } from '../refs.ts';
import { ACCENT, petName, relative, type PanelKit, type View } from './kit.ts';

const SHOWN_HELPERS = 20;

/** `outcome` is set once the event is over, and replaces the button. */
export function eventPanel(kit: PanelKit, t: Messages, ref: HomeRef, name: string, event: ActiveEvent, outcome?: string): View {
  const { title, text } = t.events[event.id];
  const others = event.helpers.length - SHOWN_HELPERS;
  const helpers = event.helpers.slice(0, SHOWN_HELPERS).map(userMention).join(' ') + (others > 0 ? ` +${others}` : '');

  const container = kit.container(
    ACCENT.copper, `## ${kit.icon(event.id)} ${title}`, text(petName({ name })), `\n${outcome ?? t.event.rule(event.goal)}`,
    `${t.event.helpers}: ${helpers || t.event.nobody}`, outcome ? undefined : `-# ${t.event.ends} ${relative(event.startedAt + EVENT_DURATION)}`,
  );
  if (!outcome) container.addActionRowComponents(kit.buttons(kit.button(`event:${encodeRef(ref)}:${event.startedAt}`, t.buttons.help, 'hand', ButtonStyle.Primary)));
  return { components: [container], files: [] };
}

/** Written with icons, so it reads the same in every language. */
export function eventReward(kit: PanelKit, event: ActiveEvent): string {
  const { fullness, happiness, xp }: Effect = PET_EVENTS[event.id].reward;
  return ([[fullness, 'bowl'], [happiness, 'heart'], [xp, 'xp']] as const)
    .filter(([amount]) => amount > 0).map(([amount, icon]) => `+${amount} ${kit.icon(icon)}`).join(' ');
}
