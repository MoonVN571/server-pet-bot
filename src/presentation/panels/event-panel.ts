import { ButtonStyle, userMention } from 'discord.js';
import type { Guild } from '../../domain/guild.ts';
import type { Effect } from '../../domain/pet.ts';
import { EVENT_DURATION, PET_EVENTS, type ActiveEvent } from '../../domain/pet-event.ts';
import { messagesIn } from '../i18n/index.ts';
import { ACCENT, petName, relative, type PanelKit, type View } from './kit.ts';

const SHOWN_HELPERS = 20;

/** `outcome` is set once the event is over, and replaces the button. */
export function eventPanel(kit: PanelKit, guild: Guild, event: ActiveEvent, outcome?: string): View {
  const t = messagesIn(guild.language);
  const { title, text } = t.events[event.id];
  const rule = event.goal === null ? t.event.personalRule : t.event.sharedRule(event.goal);
  const others = event.helpers.length - SHOWN_HELPERS;
  const helpers = event.helpers.slice(0, SHOWN_HELPERS).map(userMention).join(' ') + (others > 0 ? ` +${others}` : '');

  const container = kit.container(
    ACCENT.copper, `## ${kit.icon(event.id)} ${title}`, text(petName({ name: event.starName })), `\n${outcome ?? rule}`,
    `${t.event.helpers}: ${helpers || t.event.nobody}`, outcome ? undefined : `-# ${t.event.ends} ${relative(event.startedAt + EVENT_DURATION)}`,
  );
  if (!outcome) container.addActionRowComponents(kit.buttons(kit.button(`event:${event.startedAt}`, t.buttons.help, 'hand', ButtonStyle.Primary)));
  return { components: [container], files: [] };
}

/** Written with icons, so it reads the same in every language. */
export function eventReward(kit: PanelKit, event: ActiveEvent): string {
  const { fullness, happiness, xp }: Effect = PET_EVENTS[event.id].reward;
  return ([[fullness, 'bowl'], [happiness, 'heart'], [xp, 'xp']] as const)
    .filter(([amount]) => amount > 0).map(([amount, icon]) => `+${amount} ${kit.icon(icon)}`).join(' ');
}
