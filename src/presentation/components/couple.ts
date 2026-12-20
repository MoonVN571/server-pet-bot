import { userMention, type Client, type ModalSubmitInteraction, type User } from 'discord.js';
import type { Couples } from '../../application/couples.ts';
import type { PetRepository, Random } from '../../application/ports.ts';
import type { ChoosePet, ChooseResult } from '../../application/use-cases/choose-pet.ts';
import type { InvitePartner } from '../../application/use-cases/invite-partner.ts';
import type { ManageCouple } from '../../application/use-cases/manage-couple.ts';
import type { UpdateProfile } from '../../application/use-cases/update-profile.ts';
import { isRelation, type Relation } from '../../domain/invite.ts';
import { isSpecies } from '../../domain/species.ts';
import { SPECIES_CHANGE_PRICE } from '../../domain/couple.ts';
import type { ChangeSpecies, SpeciesResult } from '../../application/use-cases/change-species.ts';
import type { Context } from '../context.ts';
import type { ComponentHandler, ComponentInteraction, ModalHandler } from '../contracts.ts';
import { nameForm } from '../forms.ts';
import type { Pages } from '../pages.ts';
import { choosePanel, invitePanel, leavePanel, speciesPanel, notePanel, profilePanel, relationPanel } from '../panels/couple-panels.ts';
import { petName, relative, type PanelKit } from '../panels/kit.ts';
import { petPanel } from '../panels/pet-panel.ts';
import { redraw } from '../redraw.ts';

/** Sends invitations, whether they start from a command or a menu. */
export class Inviter {
  constructor(private readonly invite: InvitePartner, private readonly kit: PanelKit) {}

  /** Asks for the relation first when it is missing. */
  async begin(context: Context, to: User, relation?: Relation): Promise<void> {
    const { t } = context;
    if (to.bot) return context.whisper(t.couple.bot);
    if (to.id === context.user.id) return context.whisper(t.couple.self);
    if (!relation) return context.show(relationPanel(this.kit, await context.publicMessages(), context.user.id, to.id));
    await this.send(context, to.id, relation);
  }

  async send(context: Context, to: string, relation: Relation): Promise<boolean> {
    const { t } = context;
    const result = await this.invite.send(context.user.id, to, relation, Date.now());
    if (result.kind === 'declinedBefore') await context.whisper(t.couple.declinedBefore(relative(result.readyAt)));
    else if (result.kind !== 'sent') await context.whisper(t.couple[result.kind]);
    else await context.show(invitePanel(this.kit, await context.publicMessages(), result.invite), [to]);
    return result.kind === 'sent';
  }
}

export class InviteHandler implements ComponentHandler {
  readonly prefix = 'invite';

  constructor(private readonly invite: InvitePartner, private readonly inviter: Inviter, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, from = '', second = '', relation]: string[], context: Context): Promise<void> {
    const { t, user } = context;
    await interaction.deferUpdate();
    const all = await context.publicMessages();
    if (action === 'pick') {
      const to = interaction.isUserSelectMenu() ? interaction.users.first() : undefined;
      if (to?.bot) return context.whisper(t.couple.bot);
      if (to?.id === user.id) return context.whisper(t.couple.self);
      if (to) await redraw(interaction, relationPanel(this.kit, t, user.id, to.id));
      return;
    }
    if (action === 'send') {
      if (from !== user.id || !isRelation(relation)) return context.whisper(t.couple.notForYou);
      if (await this.inviter.send(context, second, relation)) await redraw(interaction, notePanel(this.kit, t.couple.inviteSent));
      return;
    }
    if (action !== 'accept' && action !== 'decline' && action !== 'cancel') return;

    const result = await this.invite.answer(from, Number(second), user.id, action, Date.now());
    switch (result.kind) {
      case 'gone': return redraw(interaction, notePanel(this.kit, all.couple.gone));
      case 'notForYou': case 'youHaveOne': case 'theyHaveOne': return context.whisper(t.couple[result.kind]);
      case 'declined': return redraw(interaction, notePanel(this.kit, all.couple.declined(userMention(result.invite.to))));
      case 'cancelled': return redraw(interaction, notePanel(this.kit, all.couple.cancelled(userMention(result.invite.from))));
      case 'accepted': return redraw(interaction, choosePanel(this.kit, all, result.couple));
    }
  }
}

/** Two people choosing an animal and a name together. */
export class ChooseHandler implements ComponentHandler, ModalHandler {
  readonly prefix = 'choose';

  constructor(private readonly choose: ChoosePet, private readonly couples: Couples, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, coupleId = '', species]: string[], context: Context): Promise<void> {
    const { t, user } = context;
    if (action === 'name') {
      const couple = await this.couples.of(user.id, Date.now());
      if (couple?.id !== coupleId) return context.whisper(t.couple.notForYou);
      return interaction.showModal(nameForm(`choose:name:${coupleId}`, t.couple.suggestName, t, couple.nameIdea?.name));
    }
    await interaction.deferUpdate();
    if (action === 'pick' && isSpecies(species)) return this.answer(interaction, context, await this.choose.pick(coupleId, user.id, species));
    if (action === 'fate') return this.answer(interaction, context, await this.choose.leaveToFate(coupleId, user.id));
    if (action === 'yes') return this.answer(interaction, context, await this.choose.acceptName(coupleId, user.id, Date.now()));
  }

  async submit(interaction: ModalSubmitInteraction<'cached'>, [, coupleId = '']: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    await this.answer(interaction, context, await this.choose.proposeName(coupleId, context.user.id, interaction.fields.getTextInputValue('name')));
  }

  private async answer(interaction: ComponentInteraction | ModalSubmitInteraction<'cached'>, context: Context, result: ChooseResult): Promise<void> {
    const { t } = context;
    const all = await context.publicMessages();
    switch (result.kind) {
      case 'gone': return context.whisper(t.couple.chosen);
      case 'notYours': return context.whisper(t.couple.notForYou);
      case 'invalidName': return context.whisper(t.name.invalid);
      case 'notYet': return context.whisper(t.couple.notYet);
      case 'choosing': return redraw(interaction, choosePanel(this.kit, all, result.couple));
      case 'born': {
        const { couple, pet } = result;
        const onShow = { pet, couple, ref: { coupleId: couple.id }, coaxersNeeded: 2 };
        return redraw(interaction, petPanel(this.kit, all, onShow, Date.now(), all.couple.born(petName(pet))));
      }
    }
  }
}

/** The couple page: activity, reminders, leaving and coming back. */
export class CoupleHandler implements ComponentHandler {
  readonly prefix = 'couple';

  constructor(
    private readonly manage: ManageCouple,
    private readonly species: ChangeSpecies,
    private readonly couples: Couples,
    private readonly pages: Pages,
    private readonly pets: PetRepository,
    private readonly client: Client,
    private readonly kit: PanelKit,
    private readonly random: Random,
  ) {}

  async execute(interaction: ComponentInteraction, [action, value]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    const { t, user } = context;
    const now = Date.now();
    const show = async (page: 'couple' | 'activity', note?: string) => {
      const view = await this.pages.render(page, 'server', context, Date.now(), note);
      await (typeof view === 'string' ? context.whisper(view) : redraw(interaction, view));
    };
    switch (action) {
      case 'activity': return show('activity');
      case 'stay': return show('couple');
      case 'leave': return redraw(interaction, leavePanel(this.kit, t));
      case 'remind': return show('activity', await this.remind(context, now));
      case 'goodbye': {
        const couple = await this.manage.leave(user.id, now);
        if (!couple) return show('couple');
        await this.tellPartner(couple.id, couple.partnerOf(user.id), context);
        return show('couple', couple.phase === 'ended' ? t.couple.ended : t.couple.left);
      }
      case 'species': {
        const couple = await this.couples.of(user.id, now);
        const pet = couple?.phase === 'raising' ? await this.pets.find(couple.id) : null;
        if (!couple || !pet) return show('couple');
        if (!isSpecies(value)) return redraw(interaction, speciesPanel(this.kit, t, pet.species));
        return show('couple', this.speciesNote(t, await this.species.ask(couple.id, context.actor, value, now)));
      }
      case 'speciesYes': case 'speciesNo': {
        const couple = await this.couples.of(user.id, now);
        if (!couple) return show('couple');
        const result = await this.species.answer(couple.id, context.actor, action === 'speciesYes', now);
        if (result.kind === 'changed') await context.say(this.speciesNote(await context.publicMessages(), result)!);
        return show('couple', result.kind === 'changed' ? undefined : this.speciesNote(t, result));
      }
      case 'return': {
        const couple = await this.manage.voteToReturn(user.id, now);
        return show('couple', couple?.phase === 'raising' ? t.couple.returned : undefined);
      }
    }
  }

  private speciesNote(t: Context['t'], result: SpeciesResult): string | undefined {
    if (!('home' in result)) return t.unavailable[result.kind];
    const { home, kind } = result;
    switch (kind) {
      case 'asked': return t.newSpecies.sent;
      case 'tooPoor': return t.newSpecies.tooPoor(this.kit.coins(SPECIES_CHANGE_PRICE));
      case 'changed': return `${this.kit.icon(home.pet.species)} ${t.newSpecies.changed(petName(home.pet), t.species[home.pet.species])}`;
      default: return t.newSpecies[kind];
    }
  }

  /** Sends the reminder where the button was pressed; returns a note only when it could not. */
  private async remind(context: Context, now: number): Promise<string | undefined> {
    const { t, user } = context;
    const result = await this.manage.remind(user.id, now);
    if (result.kind === 'tooSoon') return t.activity.remindSoon(relative(result.readyAt));
    if (!('partnerId' in result)) return result.kind === 'off' ? t.activity.remindOff : t.couple.solo;
    const home = await this.manage.diaryOf(user.id, now);
    const pet = home && (await this.pets.find(home.couple.id));
    const { reminders } = (await context.publicMessages()).activity;
    const line = reminders[Math.floor(this.random() * reminders.length)]!;
    await context.say(line(userMention(result.partnerId), pet ? petName(pet) : ''), [result.partnerId]);
    return undefined;
  }

  /** Privately, and without complaint when direct messages are closed. */
  private async tellPartner(coupleId: string, partnerId: string, context: Context): Promise<void> {
    const pet = await this.pets.find(coupleId);
    if (pet) await this.client.users.send(partnerId, (await context.publicMessages()).couple.leftDm(petName(pet))).catch(() => {});
  }
}

export class ProfileHandler implements ComponentHandler {
  readonly prefix = 'profile';

  constructor(private readonly update: UpdateProfile, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [field, value]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    const on = value === 'on';
    const user = await this.update.execute(context.user.id, field === 'invites' ? { acceptsInvites: on } : { acceptsReminders: on });
    await redraw(interaction, profilePanel(this.kit, context.t, user));
  }
}
