import { ActionRowBuilder, ButtonStyle, escapeMarkdown, time, TimestampStyles, userMention, UserSelectMenuBuilder } from 'discord.js';
import type { Diary } from '../../application/use-cases/manage-couple.ts';
import type { Activity } from '../../domain/activity.ts';
import type { Couple } from '../../domain/couple.ts';
import { isHomePart } from '../../domain/home.ts';
import { expiryOf, RELATIONS, type Invite } from '../../domain/invite.ts';
import { isPlace } from '../../domain/places.ts';
import { isSpecies, SPECIES, type Species } from '../../domain/species.ts';
import { SPECIES_CHANGE_PRICE } from '../../domain/couple.ts';
import type { User } from '../../domain/user.ts';
import { isItem } from '../../domain/wardrobe.ts';
import type { Messages } from '../i18n/index.ts';
import { ACCENT, petName, relative, type PanelKit, type View } from './kit.ts';

const only = (container: View['components'][number]): View => ({ components: [container], files: [] });
const date = (at: number, style: typeof TimestampStyles.LongDate | typeof TimestampStyles.ShortDateTime) => time(Math.floor(at / 1000), style);

/** For someone who is not in a couple. */
export function soloPanel(kit: PanelKit, t: Messages, note?: string): View {
  return only(kit.container(ACCENT.red, `## ${kit.icon('heart')} ${t.couple.inviteTitle}`, t.couple.solo, t.couple.soloHint, note && `\n${note}`)
    .addActionRowComponents(new ActionRowBuilder<UserSelectMenuBuilder>().addComponents(
      new UserSelectMenuBuilder().setCustomId('invite:pick').setPlaceholder(t.couple.pickPartner)))
    .addActionRowComponents(kit.buttons(kit.button('open:garden:server', t.buttons.garden, 'gift'), kit.button('open:couples:server', t.buttons.couples, 'first'))));
}

export function relationPanel(kit: PanelKit, t: Messages, from: string, to: string): View {
  return only(kit.container(ACCENT.red, t.couple.pickRelation(userMention(to)))
    .addActionRowComponents(kit.buttons(...RELATIONS.map((relation) => kit.button(`invite:send:${from}:${to}:${relation}`, t.relations[relation], null, ButtonStyle.Primary)))));
}

export function invitePanel(kit: PanelKit, t: Messages, invite: Invite): View {
  const id = `${invite.from}:${invite.createdAt}`;
  return only(kit.container(
    ACCENT.red, `## ${kit.icon('heart')} ${t.couple.inviteTitle}`,
    t.couple.invited(userMention(invite.from), userMention(invite.to), t.relations[invite.relation]), `-# ${t.couple.inviteEnds(relative(expiryOf(invite)))}`,
  ).addActionRowComponents(kit.buttons(
    kit.button(`invite:accept:${id}`, t.buttons.accept, 'heart', ButtonStyle.Success),
    kit.button(`invite:decline:${id}`, t.buttons.decline, null),
    kit.button(`invite:cancel:${id}`, t.buttons.cancel, null),
  )));
}

export const notePanel = (kit: PanelKit, note: string): View => only(kit.container(ACCENT.stone, note));

/** Both use this one, public, so each sees what the other picks. */
export function choosePanel(kit: PanelKit, t: Messages, couple: Couple): View {
  const { file, gallery } = kit.image({ kind: 'lineup' }, t.couple.chooseTitle);
  const { agreedSpecies, nameIdea, fateVotes } = couple;
  const picks = couple.members.map((id) => {
    const species = couple.picks[id];
    return species ? t.couple.picked(userMention(id), t.species[species]) : t.couple.notPicked(userMention(id));
  });
  const container = kit.container(ACCENT.gold, `## ${t.couple.chooseTitle}`, t.couple.chooseHint)
    .addMediaGalleryComponents(gallery)
    .addTextDisplayComponents(kit.text([...picks, fateVotes.length > 0 ? `-# ${t.couple.fateVotes(fateVotes.length)}` : ''].filter(Boolean).join('\n')))
    .addActionRowComponents(kit.buttons(...SPECIES.map((species) => kit.button(`choose:pick:${couple.id}:${species}`, t.species[species], species))))
    .addActionRowComponents(kit.buttons(kit.button(`choose:fate:${couple.id}`, t.couple.fate, 'lostCoin', ButtonStyle.Secondary, agreedSpecies !== null)));
  if (agreedSpecies) {
    container.addSeparatorComponents(kit.line())
      .addTextDisplayComponents(kit.text([
        t.couple.agreed(t.species[agreedSpecies]), nameIdea ? t.couple.nameIdea(userMention(nameIdea.by), petName(nameIdea)) : '',
      ].filter(Boolean).join('\n')))
      .addActionRowComponents(kit.buttons(
        ...(nameIdea ? [kit.button(`choose:yes:${couple.id}`, t.buttons.agree, 'heart', ButtonStyle.Success)] : []),
        kit.button(`choose:name:${couple.id}`, t.couple.suggestName, 'rename', nameIdea ? ButtonStyle.Secondary : ButtonStyle.Primary),
      ));
  }
  return { components: [container], files: [file] };
}

/** The couple itself: fund, activity and leaving. */
export function couplePanel(kit: PanelKit, t: Messages, couple: Couple, now: number, note?: string, species?: Species): View {
  const { endsAt } = couple;
  const container = kit.container(
    ACCENT.red, `## ${kit.icon('heart')} ${t.couple.title}`, `${couple.members.map(userMention).join(' & ')} · ${t.relations[couple.relation]}`,
    t.couple.since(date(couple.createdAt, TimestampStyles.LongDate)), t.couple.fund(kit.coins(couple.coins)), note && `\n${note}`,
  );
  if (couple.phase === 'raising') container.addSeparatorComponents(kit.line()).addTextDisplayComponents(kit.text(bondText(kit, t, couple, now)));
  if (endsAt !== null) {
    container.addSeparatorComponents(kit.line())
      .addTextDisplayComponents(kit.text(`${t.couple.hibernating(date(endsAt, TimestampStyles.ShortDateTime))}\n-# ${t.couple.returnVotes(couple.returnVotes.length)}`))
      .addActionRowComponents(kit.buttons(kit.button('couple:return', t.couple.returnVote, 'heart', ButtonStyle.Success)));
  } else {
    container.addActionRowComponents(kit.buttons(
      ...(couple.phase === 'raising' ? [
        kit.button('couple:activity', t.buttons.activity, 'quests', ButtonStyle.Primary),
        kit.button(`play:open:${couple.id}`, t.buttons.play, 'rattanBall', ButtonStyle.Primary),
      ] : []),
      kit.button('couple:leave', t.couple.leave, null, ButtonStyle.Secondary),
    ));
    if (couple.phase === 'raising') {
      const { speciesWish } = couple;
      if (speciesWish) {
        container.addTextDisplayComponents(kit.text(`${kit.icon(speciesWish.species)} ${t.newSpecies.asked(userMention(speciesWish.by), t.species[speciesWish.species])} ${t.newSpecies.hint(kit.coins(SPECIES_CHANGE_PRICE))}`))
          .addActionRowComponents(kit.buttons(
            kit.button('couple:speciesYes', t.buttons.agree, 'heart', ButtonStyle.Success),
            kit.button('couple:speciesNo', t.buttons.refuse, null),
          ));
      }
      container.addActionRowComponents(kit.buttons(
        kit.button('couple:species', t.buttons.newSpecies, species ?? null),
        kit.button('open:garden:server', t.buttons.garden, 'gift'),
        kit.button('open:couples:server', t.buttons.couples, 'first'),
      ));
    }
  }
  return only(container);
}

function bondText(kit: PanelKit, t: Messages, couple: Couple, now: number): string {
  const { bond } = couple;
  const streak = bond.streakAt(now);
  const waiting = couple.members.filter((id) => !bond.caredTodayBy(id, now));
  const next = bond.nextMilestone(now);
  const level = t.bond.levels[bond.level]!;
  const months = bond.monthsAt(now);
  const anniversary = date(bond.nextAnniversary(now), TimestampStyles.LongDate);
  return [
    `### ${kit.icon('heart')} ${t.bond.title}`,
    `${kit.icon('streak')} ${streak ? t.bond.streak(streak) : t.bond.streakNone}${bond.best ? ` · ${t.bond.best(bond.best)}` : ''}`,
    waiting.length ? t.bond.waitingFor(waiting.map(userMention).join(' & ')) : t.bond.bothToday,
    `-# ${t.bond.pass(bond.passFreeAt(now))}`,
    next ? `${kit.icon('gift')} ${t.bond.nextGift(next.days, next.days - streak, [kit.coins(next.coins), 'item' in next ? `${kit.icon(next.item)} ${t.wardrobe.items[next.item]}` : ''].filter(Boolean).join(' · '))}` : '',
    bond.nextLevelAt === null ? t.bond.closenessMax(level, bond.closeness) : t.bond.closeness(level, bond.closeness, bond.nextLevelAt),
    months ? t.bond.together(months, anniversary) : t.bond.firstMonth(anniversary),
  ].filter(Boolean).join('\n');
}

export function speciesPanel(kit: PanelKit, t: Messages, current: Species): View {
  return only(kit.container(ACCENT.gold, `## ${t.newSpecies.title}`, t.newSpecies.hint(kit.coins(SPECIES_CHANGE_PRICE)))
    .addActionRowComponents(kit.buttons(...SPECIES.map((species) => kit.button(`couple:species:${species}`, t.species[species], species, ButtonStyle.Primary, species === current))))
    .addActionRowComponents(kit.buttons(kit.button('couple:stay', t.buttons.cancel, null))));
}

export function leavePanel(kit: PanelKit, t: Messages): View {
  return only(kit.container(ACCENT.stone, t.couple.leaveAsk).addActionRowComponents(kit.buttons(
    kit.button('couple:stay', t.couple.stay, 'heart', ButtonStyle.Primary),
    kit.button('couple:goodbye', t.couple.leaveYes, null, ButtonStyle.Danger),
  )));
}

const SHOWN_ENTRIES = 15;

export function activityPanel(kit: PanelKit, t: Messages, { couple, recent, week }: Diary, species: keyof Messages['stages'], note?: string): View {
  const line = (entry: Activity) => {
    // Chats are only counted per day, so no time is shown for them.
    const when = entry.type === 'chat' ? time(Math.floor(entry.at / 1000), TimestampStyles.ShortDate) : relative(entry.at);
    return `${when} · ${userMention(entry.userId)} ${describe(t, entry, species)}`;
  };
  const container = kit.container(ACCENT.leaf, `## ${kit.icon('quests')} ${t.activity.title}`, note && `${note}\n`, `**${t.activity.today}**`,
    ...week.map(({ userId, caredToday }) => `${userMention(userId)} ${caredToday ? t.activity.cared : t.activity.notCared}`))
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text([`**${t.activity.week}**`, ...week.map(({ userId, care, xp }) => t.activity.share(userMention(userId), care, xp))].join('\n')))
    .addSeparatorComponents(kit.line())
    .addTextDisplayComponents(kit.text([`**${t.activity.diary}**`, ...(recent.length ? recent.slice(0, SHOWN_ENTRIES).map(line) : [t.activity.empty]), `-# ${t.activity.privacy}`].join('\n')));
  if (couple.phase === 'raising') container.addActionRowComponents(kit.buttons(kit.button('couple:remind', t.activity.remind, 'xp', ButtonStyle.Primary)));
  return only(container);
}

function describe(t: Messages, { type, count, detail }: Activity, species: keyof Messages['stages']): string {
  switch (type) {
    case 'chat': return t.activity.chat(count);
    case 'gate': return t.activity.gate(isHomePart(detail) ? t.home.parts[detail].name : '');
    case 'item': return t.activity.item(isItem(detail) ? t.wardrobe.items[detail] : '');
    case 'evolved': return t.activity.evolved(t.stages[species][detail as keyof Messages['stages']['dog']] ?? '');
    case 'streak': return t.activity.streak(Number(detail));
    case 'milestone': return t.activity.milestone(Number(detail));
    case 'anniversary': return t.activity.anniversary(Number(detail));
    case 'species': return t.activity.species(isSpecies(detail) ? t.species[detail] : '');
    case 'luckyMoney': return t.activity.luckyMoney(Number(detail));
    case 'dice': return t.activity.dice(Number(detail));
    case 'depart': case 'packed': case 'welcome': return t.activity[type](isPlace(detail) ? t.places[detail] : '');
    case 'play': return t.activity.play(detail === 'guessed');
    case 'rename': return `${t.activity.types.rename}: ${escapeMarkdown(detail ?? '')}`;
    default: return t.activity.types[type];
  }
}

export function profilePanel(kit: PanelKit, t: Messages, user: User): View {
  const choice = (field: string, on: boolean) => kit.buttons(
    kit.button(`profile:${field}:on`, t.setup.on, null, on ? ButtonStyle.Primary : ButtonStyle.Secondary, on),
    kit.button(`profile:${field}:off`, t.setup.off, null, on ? ButtonStyle.Secondary : ButtonStyle.Primary, !on),
  );
  return only(kit.container(ACCENT.stone, `## ${t.profile.title}`, t.profile.invites)
    .addActionRowComponents(choice('invites', user.acceptsInvites))
    .addTextDisplayComponents(kit.text(t.profile.reminders))
    .addActionRowComponents(choice('reminders', user.acceptsReminders)));
}
